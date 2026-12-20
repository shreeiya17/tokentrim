import { ASSUMPTIONS } from "../lib/engine/engine";
import { getModel } from "../lib/engine/pricing";
import type { LeverSavings, Report } from "../lib/engine/types";

const usd = (n: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: Math.abs(n) < 100 ? 2 : 0 }).format(n);

const LEVERS: ReadonlyArray<readonly [keyof LeverSavings, string]> = [
  ["downgrade", "Model change"],
  ["routing", "Routing easy requests"],
  ["batch", "Batch pricing"],
  ["caching", "Prompt caching"],
  ["committed", "Committed capacity (20% off)"],
];

export default function Results({ report }: { report: Report }) {
  const t = report.totals;
  const max = Math.max(1, ...LEVERS.map(([k]) => t.levers[k]));

  return (
    <div>
      <h2 className="text-2xl font-bold">Your savings report</h2>

      <div className="mt-4 grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-300 bg-white p-5">
          <p className="text-sm text-slate-700">You spend today</p>
          <p className="mt-1 text-4xl font-bold">{usd(t.currentMonthly)}<span className="text-base font-normal text-slate-600"> /month</span></p>
        </div>
        <div className="rounded-xl border border-slate-300 bg-white p-5">
          <p className="text-sm text-slate-700">Optimised spend</p>
          <p className="mt-1 text-4xl font-bold">{usd(t.optimizedMonthly)}<span className="text-base font-normal text-slate-600"> /month</span></p>
        </div>
        <div className="rounded-xl border-2 border-emerald-700 bg-emerald-50 p-5">
          <p className="text-sm text-emerald-900">Potential savings per year</p>
          <p className="mt-1 text-4xl font-bold text-emerald-900">{usd(t.savingsAnnual)}</p>
          <p className="text-sm text-emerald-900">{usd(t.savingsMonthly)} per month</p>
        </div>
      </div>

      {report.verdict === "meterline" && (
        <div className="mt-6 rounded-xl bg-slate-900 p-6 text-white">
          <h3 className="text-xl font-bold">You could capture more with Meterline</h3>
          <p className="mt-2 text-slate-200">
            At this volume, committed capacity and automatic routing to the cheapest model that can handle each request matter most. Meterline sells discounted capacity and runs the routing gateway for you.
          </p>
        </div>
      )}
      {report.verdict === "low" && (
        <div className="mt-6 rounded-xl border border-slate-300 bg-white p-6">
          <h3 className="text-xl font-bold">Your setup is already efficient</h3>
          <p className="mt-2 text-slate-700">
            We found about {usd(t.savingsMonthly)} per month and we will not invent more. Prices change often, so the best next step is to check again when a provider cuts prices.
          </p>
        </div>
      )}

      <h3 className="mt-10 text-xl font-bold">Where the savings come from</h3>
      <p className="text-sm text-slate-700">Levers are applied in this order so nothing is counted twice: model change or routing, then batch, then caching on the chosen model, then the committed discount.</p>
      <ul className="mt-4 space-y-3">
        {LEVERS.map(([key, label]) => (
          <li key={key}>
            <div className="flex justify-between text-sm font-medium">
              <span>{label}</span>
              <span>{usd(t.levers[key])} per month</span>
            </div>
            <div className="mt-1 h-4 rounded bg-slate-200" aria-hidden="true">
              <div className="h-4 rounded bg-emerald-700" style={{ width: `${(t.levers[key] / max) * 100}%` }} />
            </div>
          </li>
        ))}
      </ul>

      <h3 className="mt-10 text-xl font-bold">Line by line</h3>
      <div className="mt-4 space-y-6">
        {report.lines.map((r, i) => (
          <article key={r.lineId} className="rounded-xl border border-slate-300 bg-white p-5">
            <h4 className="font-semibold">Line {i + 1}: {getModel(r.currentModelId).name}</h4>
            <p className="mt-1 text-slate-700">
              {usd(r.currentMonthly)} now, {usd(r.optimizedMonthly)} after changes. Saves {usd(r.savingsMonthly)} per month.
            </p>
            <p className="mt-2">{r.reason}</p>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[32rem] text-left text-sm">
                <caption className="mb-2 text-left font-medium">Top model options for this line</caption>
                <thead>
                  <tr className="border-b border-slate-300">
                    <th scope="col" className="py-2 pr-3">Model</th>
                    <th scope="col" className="py-2 pr-3">Quality tier</th>
                    <th scope="col" className="py-2 pr-3">Monthly cost</th>
                    <th scope="col" className="py-2">Trade-off</th>
                  </tr>
                </thead>
                <tbody>
                  {r.options.map((o) => (
                    <tr key={o.modelId} className="border-b border-slate-200 align-top">
                      <th scope="row" className="py-2 pr-3 font-medium">{o.name}</th>
                      <td className="py-2 pr-3">{o.tier}</td>
                      <td className="py-2 pr-3">{usd(o.monthlyCost)}</td>
                      <td className="py-2">{o.tradeoff}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </article>
        ))}
      </div>

      <details className="mt-8 rounded-xl border border-slate-300 bg-white p-5">
        <summary className="cursor-pointer font-semibold">How this was calculated</summary>
        <ul className="mt-3 list-disc space-y-1 pl-5 text-slate-700">
          <li>Prices are per million tokens from each provider&rsquo;s official pricing page, checked 2026-12-17 and applied for {report.date}.</li>
          <li>Your current spend assumes no caching and no batch use today.</li>
          <li>Committed capacity assumes a flat {Math.round(ASSUMPTIONS.committedDiscount * 100)}% off list price, applied to spend left after the other levers.</li>
          <li>Caching assumes {Math.round(ASSUMPTIONS.cacheMissRate * 100)}% of cached tokens are re-written to the cache.</li>
          <li>Quality tiers follow a public benchmark leaderboard. Test any suggested model on your own prompts before switching.</li>
        </ul>
      </details>
    </div>
  );
}
