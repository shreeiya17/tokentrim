import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Results from "../../../components/Results";
import { loadReport, type StoredReport } from "../../../lib/db";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }> };

const usd = (n: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n);

async function safeLoad(id: string): Promise<StoredReport | null> {
  try {
    return await loadReport(id);
  } catch {
    return null;
  }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const stored = await safeLoad(id);
  if (!stored) return { title: "Report not found | TokenTrim" };
  const t = stored.report.totals;
  const title = `This LLM workload could save ${usd(t.savingsAnnual)} a year`;
  const description = `Spend today ${usd(t.currentMonthly)} a month, optimised ${usd(t.optimizedMonthly)} a month. Calculated with TokenTrim.`;
  return {
    title,
    description,
    openGraph: { title, description, type: "website" },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function SharedReport({ params }: Props) {
  const { id } = await params;
  const stored = await loadReport(id).catch(() => null);
  if (!stored) notFound();
  return (
    <main className="mx-auto max-w-4xl px-4 py-10 sm:py-14">
      <p className="text-sm font-semibold uppercase tracking-wide text-emerald-800">TokenTrim shared report</p>
      <p className="mt-2 text-slate-700">Shared reports show models, volumes and savings only. Email and company details are never included.</p>
      <div className="mt-8">
        <Results report={stored.report} />
      </div>
      <div className="mt-12 rounded-xl border-2 border-emerald-700 bg-emerald-50 p-6">
        <h2 className="text-xl font-bold">Check your own LLM spend</h2>
        <p className="mt-1 text-slate-700">It takes about a minute and it is free.</p>
        <Link href="/" className="mt-4 inline-block rounded-md bg-emerald-800 px-5 py-3 font-semibold text-white hover:bg-emerald-900">Run my own report</Link>
      </div>
    </main>
  );
}
