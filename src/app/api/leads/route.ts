import { NextResponse } from "next/server";
import { z } from "zod";
import { loadReport, saveLead } from "../../../lib/db";
import { sendReportEmail } from "../../../lib/email";
import { clientIp, rateLimit } from "../../../lib/limits";
import { getStore } from "../../../lib/redis";

const leadSchema = z.object({
  reportId: z.string().regex(/^[A-Za-z0-9_-]{6,20}$/),
  email: z.string().trim().max(200).pipe(z.email()),
  company: z.string().trim().max(100).optional(),
  role: z.string().trim().max(100).optional(),
  spendBand: z.enum(["under_100", "100_1k", "1k_10k", "over_10k", "unsure"]).optional(),
  intent: z.enum(["report", "call", "price_alert"]).default("report"),
  website: z.string().max(200).optional(),
});

export async function POST(req: Request) {
  const store = getStore();
  if (!store) return NextResponse.json({ ok: false, error: "The service is not configured." }, { status: 503 });
  if (Number(req.headers.get("content-length") ?? 0) > 5_000) return NextResponse.json({ ok: false, error: "Request too large." }, { status: 413 });

  const limit = await rateLimit(store, "leads", clientIp(req), 5, 3600);
  if (!limit.allowed) return NextResponse.json({ ok: false, error: "Too many submissions. Please try again later." }, { status: 429 });

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Bad request." }, { status: 400 });
  }
  const parsed = leadSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ ok: false, error: "Please check the email address and try again." }, { status: 422 });
  const lead = parsed.data;

  // Hidden honeypot field: real people never fill it in, simple bots do.
  if (lead.website) return NextResponse.json({ ok: true, emailSent: false });

  try {
    const stored = await loadReport(lead.reportId);
    if (!stored) return NextResponse.json({ ok: false, error: "That report was not found." }, { status: 404 });
    await saveLead({
      reportId: lead.reportId,
      email: lead.email,
      company: lead.company || undefined,
      role: lead.role || undefined,
      spendBand: lead.spendBand,
      intent: lead.intent,
      wantsCall: lead.intent === "call",
    });
    const link = `${new URL(req.url).origin}/r/${lead.reportId}`;
    const t = stored.report.totals;
    const emailSent = await sendReportEmail(lead.email, link, t.savingsMonthly, t.savingsAnnual);
    return NextResponse.json({ ok: true, emailSent, link });
  } catch {
    return NextResponse.json({ ok: false, error: "Could not save your details. Please try again." }, { status: 500 });
  }
}
