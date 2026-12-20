import { NextResponse } from "next/server";
import { INTAKE_UNAVAILABLE } from "../../../lib/constants";
import { makeGroqCaller } from "../../../lib/groq";
import { runIntake } from "../../../lib/intake";
import { clientIp, dailyCapMicro, rateLimit } from "../../../lib/limits";
import { getStore } from "../../../lib/redis";

const STATUS = { empty: 400, too_long: 400, cap: 429, llm_error: 502, invalid: 422, no_workload: 422 } as const;

export async function POST(req: Request) {
  const apiKey = process.env.GROQ_API_KEY;
  const store = getStore();
  if (!apiKey || !store) return NextResponse.json({ ok: false, reason: "unavailable", message: INTAKE_UNAVAILABLE }, { status: 503 });

  const limit = await rateLimit(store, "intake", clientIp(req), 10, 3600);
  if (!limit.allowed) {
    return NextResponse.json({ ok: false, reason: "rate_limited", message: "You have used the AI helper many times this hour. Please fill in the form by hand or try again later." }, { status: 429 });
  }

  let text = "";
  try {
    const body = (await req.json()) as { text?: unknown };
    if (typeof body.text === "string") text = body.text;
  } catch {
    return NextResponse.json({ ok: false, reason: "invalid", message: "Bad request." }, { status: 400 });
  }

  const result = await runIntake(text, { store, callLlm: makeGroqCaller(apiKey), capMicro: dailyCapMicro(process.env.DAILY_LLM_CAP_USD) });
  return NextResponse.json(result, { status: result.ok ? 200 : STATUS[result.reason] });
}
