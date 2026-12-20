"use client";

import { useState } from "react";
import { SPEND_BANDS } from "../lib/constants";
import type { Verdict, WorkloadLine } from "../lib/engine/types";

const field = "mt-1 w-full rounded-md border border-slate-400 bg-white px-3 py-2 text-base focus:outline-2 focus:outline-emerald-700";

export default function SaveReport({ lines, verdict }: { lines: WorkloadLine[]; verdict: Verdict }) {
  const [reportId, setReportId] = useState<string | null>(null);
  const [link, setLink] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [wantsCall, setWantsCall] = useState(verdict === "meterline");

  const priceAlert = verdict === "low";
  const heading = priceAlert ? "Tell me when prices drop for my stack" : verdict === "meterline" ? "Save this report and talk to Meterline" : "Save this report by email";
  const button = priceAlert ? "Notify me" : "Email me this report";

  async function ensureReport(): Promise<string> {
    if (reportId) return reportId;
    const res = await fetch("/api/reports", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ lines }) });
    const data = (await res.json()) as { ok: boolean; id?: string; error?: string };
    if (!data.ok || !data.id) throw new Error(data.error ?? "Could not create the report.");
    setReportId(data.id);
    setLink(`${window.location.origin}/r/${data.id}`);
    return data.id;
  }

  async function createLink() {
    setBusy(true);
    setMessage("");
    try {
      await ensureReport();
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setBusy(true);
    setMessage("");
    try {
      const id = await ensureReport();
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          reportId: id,
          email: String(form.get("email") ?? ""),
          company: String(form.get("company") ?? ""),
          role: String(form.get("role") ?? ""),
          spendBand: form.get("spendBand") || undefined,
          intent: priceAlert ? "price_alert" : wantsCall ? "call" : "report",
          website: String(form.get("website") ?? ""),
        }),
      });
      const data = (await res.json()) as { ok: boolean; emailSent?: boolean; error?: string };
      if (!data.ok) throw new Error(data.error ?? "Could not save your details.");
      setDone(true);
      setMessage(
        data.emailSent
          ? "Done. Check your inbox for the link."
          : "Your details are saved. We could not send the email right now, so use the shareable link above to open or share your report.",
      );
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section aria-labelledby="save-h" className="mt-10 rounded-xl border border-slate-300 bg-white p-5 sm:p-6">
      <h3 id="save-h" className="text-xl font-bold">{heading}</h3>

      {!done && (
        <form onSubmit={onSubmit} className="mt-4 grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label htmlFor="lead-email" className="font-medium">Email address</label>
            <input id="lead-email" name="email" type="email" required autoComplete="email" className={field} />
          </div>
          <div>
            <label htmlFor="lead-company" className="font-medium">Company (optional)</label>
            <input id="lead-company" name="company" type="text" maxLength={100} autoComplete="organization" className={field} />
          </div>
          <div>
            <label htmlFor="lead-role" className="font-medium">Your role (optional)</label>
            <input id="lead-role" name="role" type="text" maxLength={100} autoComplete="organization-title" className={field} />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="lead-spend" className="font-medium">Monthly LLM spend (optional)</label>
            <select id="lead-spend" name="spendBand" defaultValue="" className={field}>
              <option value="">Prefer not to say</option>
              {SPEND_BANDS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </div>
          {verdict === "meterline" && (
            <div className="sm:col-span-2">
              <label className="flex items-center gap-2 font-medium">
                <input type="checkbox" checked={wantsCall} onChange={(e) => setWantsCall(e.target.checked)} className="h-5 w-5" />
                I would like a call with Meterline about capturing these savings
              </label>
            </div>
          )}
          <div aria-hidden="true" className="absolute left-[-9999px]">
            <label htmlFor="lead-website">Leave this field empty</label>
            <input id="lead-website" name="website" type="text" tabIndex={-1} autoComplete="off" />
          </div>
          <div className="sm:col-span-2">
            <button type="submit" disabled={busy} className="rounded-md bg-emerald-800 px-6 py-3 font-semibold text-white hover:bg-emerald-900 disabled:opacity-60">{busy ? "Working..." : button}</button>
            <p className="mt-2 text-sm text-slate-600">Your email is never shown on the shared version of the report.</p>
          </div>
        </form>
      )}

      <div className="mt-4 border-t border-slate-200 pt-4">
        <p className="mb-2 text-sm text-slate-700">Not the person who pays the bill? Create a link and send it to whoever does.</p>
        {!link && (
          <button type="button" onClick={createLink} disabled={busy} className="rounded-md border border-slate-500 bg-white px-4 py-2 font-medium hover:bg-slate-100 disabled:opacity-60">Create a shareable link</button>
        )}
        {link && (
          <div>
            <label htmlFor="share-link" className="font-medium">Shareable link</label>
            <div className="mt-1 flex gap-2">
              <input id="share-link" readOnly value={link} className={`${field} mt-0`} onFocus={(e) => e.currentTarget.select()} />
              <button type="button" onClick={() => navigator.clipboard?.writeText(link)} className="rounded-md border border-slate-500 bg-white px-4 py-2 font-medium hover:bg-slate-100">Copy</button>
            </div>
          </div>
        )}
      </div>
      <p role="status" aria-live="polite" className="mt-3 text-slate-800">{message}</p>
    </section>
  );
}
