const usd = (n: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n);

/** Sends the report link with Resend. Returns false instead of throwing, so a lead is never lost to an email problem. */
export async function sendReportEmail(to: string, link: string, monthly: number, annual: number): Promise<boolean> {
  const key = process.env.RESEND_API_KEY;
  if (!key) return false;
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${key}` },
      body: JSON.stringify({
        from: `TokenTrim <${process.env.RESEND_FROM || "onboarding@resend.dev"}>`,
        to: [to],
        subject: `Your TokenTrim report: about ${usd(annual)} a year in possible savings`,
        html: `<p>Your LLM cost report is ready.</p><p>Estimated savings: <strong>${usd(monthly)} per month</strong>, or <strong>${usd(annual)} per year</strong>.</p><p><a href="${link}">Open your report</a></p><p>Prices come from each provider's official pricing page. Test any suggested model on your own prompts before switching.</p>`,
      }),
    });
    if (!res.ok) console.error("Resend rejected the email:", res.status, await res.text());
    return res.ok;
  } catch (err) {
    console.error("Resend request failed:", err);
    return false;
  }
}
