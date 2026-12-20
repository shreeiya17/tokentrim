import { ImageResponse } from "next/og";
import { loadReport } from "./db";

const usd = (n: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n);

export async function renderOg(id: string): Promise<ImageResponse> {
  let annual: number | null = null;
  let monthly: number | null = null;
  let current: number | null = null;
  try {
    const r = await loadReport(id);
    if (r) {
      annual = r.report.totals.savingsAnnual;
      monthly = r.report.totals.savingsMonthly;
      current = r.report.totals.currentMonthly;
    }
  } catch {
    /* fall through to the generic card */
  }
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#064e3b", color: "white", padding: 64, fontFamily: "sans-serif" }}>
        <div style={{ display: "flex", fontSize: 36, fontWeight: 700 }}>TokenTrim</div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", fontSize: 40, color: "#a7f3d0" }}>{annual === null ? "Cut your LLM API bill" : "This LLM workload could save"}</div>
          <div style={{ display: "flex", fontSize: 140, fontWeight: 800, lineHeight: 1.1 }}>{annual === null ? "Free report" : `${usd(annual)} a year`}</div>
          {monthly !== null && current !== null && (
            <div style={{ display: "flex", fontSize: 36, marginTop: 16 }}>{`${usd(monthly)} less per month than the ${usd(current)} spent today`}</div>
          )}
        </div>
        <div style={{ display: "flex", fontSize: 30, color: "#a7f3d0" }}>Check your own workload for free</div>
      </div>
    ),
    { width: 1200, height: 630 },
  );
}
