import fs from "node:fs";
const labels = { anthropic: "Anthropic", openai: "OpenAI", google: "Google (Gemini)", mistral: "Mistral", deepseek: "DeepSeek", groq: "Groq (open-weight models)" };
const models = JSON.parse(fs.readFileSync("src/data/models.json", "utf8"));
let out = "# Pricing Sources\n\nAll prices are USD per 1M tokens from each provider's official pricing page. This file is generated from `src/data/models.json` by `scripts/gen-pricing-sources.mjs`.\n";
for (const [p, label] of Object.entries(labels)) {
  out += `\n## ${label}\n`;
  for (const m of models.filter((x) => x.provider === p)) {
    out += `- ${m.name}: input $${m.input} / output $${m.output} per 1M tokens — ${m.source} — checked ${m.checked}\n`;
    if (m.cachedInput != null) out += `  - Prompt caching: read $${m.cachedInput}${m.cacheWriteMultiplier ? `, write ${m.cacheWriteMultiplier}x input` : ""} per 1M tokens — ${m.source} — checked ${m.checked}\n`;
    if (m.batchDiscount != null) out += `  - Batch: ${m.batchDiscount * 100}% off — ${m.source} — checked ${m.checked}\n`;
    if (m.notes) out += `  - Note: ${m.notes}\n`;
  }
}
fs.writeFileSync("PRICING_SOURCES.md", out);
console.log("wrote PRICING_SOURCES.md");
