import { neon } from "@neondatabase/serverless";
import { randomBytes } from "node:crypto";
import type { Report, WorkloadLine } from "./engine/types";

function sql() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  return neon(url);
}

export interface StoredReport {
  id: string;
  createdAt: string;
  lines: WorkloadLine[];
  report: Report;
}

const ID_PATTERN = /^[A-Za-z0-9_-]{6,20}$/;
export const isReportId = (id: string) => ID_PATTERN.test(id);

/** Stores only models, volumes and savings. Lead details live in a separate table and are never part of a report. */
export async function saveReport(lines: WorkloadLine[], report: Report): Promise<string> {
  const id = randomBytes(8).toString("base64url");
  const payload = JSON.stringify({ lines, report });
  await sql()`insert into reports (id, savings_monthly, payload) values (${id}, ${report.totals.savingsMonthly}, ${payload}::jsonb)`;
  return id;
}

export async function loadReport(id: string): Promise<StoredReport | null> {
  if (!isReportId(id)) return null;
  const rows = await sql()`select id, created_at, payload from reports where id = ${id}`;
  const row = rows[0];
  if (!row) return null;
  const payload = row.payload as { lines: WorkloadLine[]; report: Report };
  return { id: String(row.id), createdAt: new Date(row.created_at as string).toISOString(), lines: payload.lines, report: payload.report };
}

export interface LeadInput {
  reportId: string;
  email: string;
  company?: string;
  role?: string;
  spendBand?: string;
  intent: "report" | "call" | "price_alert";
  wantsCall: boolean;
}

export async function saveLead(l: LeadInput): Promise<void> {
  await sql()`insert into leads (report_id, email, company, role, spend_band, intent, wants_call)
    values (${l.reportId}, ${l.email}, ${l.company ?? null}, ${l.role ?? null}, ${l.spendBand ?? null}, ${l.intent}, ${l.wantsCall})`;
}
