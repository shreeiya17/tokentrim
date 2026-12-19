import tiersData from "../../data/tiers.json";
import { MODELS, getModel, priceAt } from "./pricing";
import type {
  LeverOptions,
  LeverSavings,
  LineResult,
  ModelOption,
  ModelPrice,
  Plan,
  Quality,
  Report,
  TaskType,
  TiersConfig,
  Verdict,
  WorkloadLine,
} from "./types";

export const tiers = tiersData as unknown as TiersConfig;

/** Every assumption the engine makes. Shown to users and documented in ARCHITECTURE.md. */
export const ASSUMPTIONS = {
  committedDiscount: 0.2, // Meterline: flat 20% off list price
  cacheMissRate: 0.1, // share of cached-prefix tokens that must be re-written to cache
  routingShare: { chat: 0.4, classification: 0.7, summarisation: 0.5, code: 0.15, rag: 0.3, agentic: 0.1 } as Record<TaskType, number>,
  lowSavingsUsd: 50,
  highSavingsUsd: 1000,
} as const;

const NONE: LeverOptions = { batch: false, cache: false };
const FULL: LeverOptions = { batch: true, cache: true };

/** Monthly cost of `share` of a line's traffic on one model with the chosen levers applied. */
export function lineCost(m: ModelPrice, line: WorkloadLine, share: number, opt: LeverOptions): number {
  const requests = line.requestsPerMonth * share;
  const prefix = opt.cache && m.cachedInput !== null ? line.repeatedPrefixShare : 0;
  const batchShare = opt.batch && m.batchDiscount !== null ? line.batchableShare : 0;
  const discount = m.batchDiscount ?? 0;
  const write = m.input * (m.cacheWriteMultiplier ?? 1);
  const cachedEff = m.cachedInput === null ? m.input : (1 - ASSUMPTIONS.cacheMissRate) * m.cachedInput + ASSUMPTIONS.cacheMissRate * write;
  const inputRealtime = line.inputTokens * ((1 - prefix) * m.input + prefix * cachedEff);
  const cachedInBatch = m.cacheStacksWithBatch === true ? cachedEff : m.input;
  const inputBatch = line.inputTokens * ((1 - prefix) * m.input + prefix * cachedInBatch) * (1 - discount);
  const outputCost = line.outputTokens * m.output;
  const perRequest = (1 - batchShare) * (inputRealtime + outputCost) + batchShare * (inputBatch + outputCost * (1 - discount));
  return (requests * perRequest) / 1_000_000;
}

export function baselineCost(line: WorkloadLine, date: string): number {
  return lineCost(priceAt(getModel(line.modelId), date), line, 1, NONE);
}

function planCost(plan: Plan, line: WorkloadLine, opt: LeverOptions, date: string): number {
  return plan.parts.reduce((sum, p) => sum + lineCost(priceAt(getModel(p.modelId), date), line, p.share, opt), 0);
}

function eligible(m: ModelPrice, quality: Quality, task: TaskType): boolean {
  if (quality === "frontier") return tiers.frontier.includes(m.id);
  return tiers.tierRank[m.tier] >= tiers.tierRank[tiers.minTier[task][quality]];
}

function tradeoffFor(m: ModelPrice, current: ModelPrice): string {
  let t: string;
  if (m.id === current.id) t = "Keep your current model and apply the pricing levers only.";
  else if (tiers.tierRank[m.tier] < tiers.tierRank[current.tier]) t = "Lower quality tier: test it on your own prompts before switching.";
  else if (m.provider !== current.provider) t = "Same quality tier from another provider: check integration, limits and data terms.";
  else t = "Same provider and tier: a low-risk switch.";
  return m.tierEvidence === "judgment" ? t + " Its tier is a judgment call, not a benchmark score." : t;
}

const usd = (n: number) => `$${Math.round(n).toLocaleString("en-US")}`;

export function analyzeLine(line: WorkloadLine, date: string): LineResult {
  const current = priceAt(getModel(line.modelId), date);
  const all = MODELS.map((m) => priceAt(m, date));
  const baseline = lineCost(current, line, 1, NONE);

  const plans: Plan[] = [{ kind: "stay", parts: [{ modelId: current.id, share: 1 }] }];
  for (const m of all) {
    if (m.id === current.id || !eligible(m, line.quality, line.task)) continue;
    if (lineCost(m, line, 1, NONE) > baseline) continue;
    plans.push({ kind: "downgrade", parts: [{ modelId: m.id, share: 1 }] });
  }
  if (line.quality !== "frontier" && tiers.tierRank[current.tier] > 1) {
    const smalls = all.filter((m) => m.tier === "small" && m.id !== current.id);
    smalls.sort((a, b) => lineCost(a, line, 1, FULL) - lineCost(b, line, 1, FULL));
    const small = smalls[0];
    if (small && lineCost(small, line, 1, NONE) < baseline) {
      const r = ASSUMPTIONS.routingShare[line.task];
      plans.push({ kind: "routing", parts: [{ modelId: small.id, share: r }, { modelId: current.id, share: 1 - r }] });
    }
  }

  let best = plans[0];
  let bestCost = planCost(best, line, FULL, date);
  for (const p of plans.slice(1)) {
    const c = planCost(p, line, FULL, date);
    if (c < bestCost - 1e-9) {
      best = p;
      bestCost = c;
    }
  }

  // Levers are applied in a fixed order so savings are never double-counted:
  // model change -> batch -> caching (on the chosen model) -> committed discount.
  const afterModel = planCost(best, line, NONE, date);
  const afterBatch = planCost(best, line, { batch: true, cache: false }, date);
  const afterCache = planCost(best, line, FULL, date);
  const committed = afterCache * ASSUMPTIONS.committedDiscount;
  const optimized = afterCache - committed;
  const modelSaving = baseline - afterModel;
  const levers: LeverSavings = {
    downgrade: best.kind === "downgrade" ? modelSaving : 0,
    routing: best.kind === "routing" ? modelSaving : 0,
    batch: afterModel - afterBatch,
    caching: afterBatch - afterCache,
    committed,
  };

  const singles = plans
    .filter((p) => p.parts.length === 1)
    .map((p): ModelOption => {
      const m = priceAt(getModel(p.parts[0].modelId), date);
      return {
        modelId: m.id,
        name: m.name,
        tier: m.tier,
        monthlyCost: planCost(p, line, FULL, date) * (1 - ASSUMPTIONS.committedDiscount),
        tradeoff: tradeoffFor(m, current),
      };
    })
    .sort((a, b) => a.monthlyCost - b.monthlyCost)
    .slice(0, 3);

  const target = priceAt(getModel(best.parts[0].modelId), date);
  const saved = baseline - optimized;
  let action: string;
  if (best.kind === "downgrade") action = `Switch to ${target.name} (${target.tier} tier, meets your quality requirement for this task)`;
  else if (best.kind === "routing") action = `Route about ${Math.round(best.parts[0].share * 100)}% of easy requests to ${target.name} and keep the rest on ${current.name}`;
  else action = `Keep ${current.name}, since no cheaper model meets your quality requirement`;
  const reason = `${action}; with batch, caching and the committed discount this saves about ${usd(saved)} per month.`;

  return {
    lineId: line.id,
    currentModelId: current.id,
    currentMonthly: baseline,
    plan: best,
    levers,
    optimizedMonthly: optimized,
    savingsMonthly: saved,
    reason,
    options: singles,
  };
}

export function analyzeWorkload(lines: WorkloadLine[], date: string): Report {
  const results = lines.map((l) => analyzeLine(l, date));
  const sum = (f: (r: LineResult) => number) => results.reduce((s, r) => s + f(r), 0);
  const levers: LeverSavings = {
    downgrade: sum((r) => r.levers.downgrade),
    routing: sum((r) => r.levers.routing),
    batch: sum((r) => r.levers.batch),
    caching: sum((r) => r.levers.caching),
    committed: sum((r) => r.levers.committed),
  };
  const currentMonthly = sum((r) => r.currentMonthly);
  const optimizedMonthly = sum((r) => r.optimizedMonthly);
  const savingsMonthly = currentMonthly - optimizedMonthly;
  let verdict: Verdict = "standard";
  if (savingsMonthly > ASSUMPTIONS.highSavingsUsd) verdict = "meterline";
  else if (savingsMonthly < ASSUMPTIONS.lowSavingsUsd) verdict = "low";
  return {
    date,
    lines: results,
    totals: { currentMonthly, optimizedMonthly, savingsMonthly, savingsAnnual: savingsMonthly * 12, levers },
    verdict,
  };
}
