import { NextResponse } from "next/server";
import { analyzeWorkload } from "../../../lib/engine/engine";
import type { WorkloadLine } from "../../../lib/engine/types";
import { saveReport } from "../../../lib/db";
import { clientIp, rateLimit } from "../../../lib/limits";
import { getStore } from "../../../lib/redis";
import { intakeSchema } from "../../../lib/schemas/workload";

export async function POST(req: Request) {
  const store = getStore();
  if (!store) return NextResponse.json({ ok: false, error: "The service is not configured." }, { status: 503 });
  if (Number(req.headers.get("content-length") ?? 0) > 20_000) return NextResponse.json({ ok: false, error: "Request too large." }, { status: 413 });

  const limit = await rateLimit(store, "reports", clientIp(req), 30, 3600);
  if (!limit.allowed) return NextResponse.json({ ok: false, error: "Too many requests. Please try again later." }, { status: 429 });

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Bad request." }, { status: 400 });
  }
  const parsed = intakeSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ ok: false, error: "The workload values are not valid." }, { status: 422 });

  // The server recalculates everything, so a shared report can never show numbers the engine did not produce.
  const lines: WorkloadLine[] = parsed.data.lines.map((l, i) => ({
    id: String(i + 1),
    modelId: l.modelId,
    requestsPerMonth: l.requestsPerMonth,
    inputTokens: l.inputTokens,
    outputTokens: l.outputTokens,
    task: l.task,
    quality: l.quality,
    repeatedPrefixShare: l.repeatedPrefixShare,
    batchableShare: l.batchableShare,
  }));
  const report = analyzeWorkload(lines, new Date().toISOString().slice(0, 10));
  try {
    const id = await saveReport(lines, report);
    return NextResponse.json({ ok: true, id });
  } catch {
    return NextResponse.json({ ok: false, error: "Could not save the report. Please try again." }, { status: 500 });
  }
}
