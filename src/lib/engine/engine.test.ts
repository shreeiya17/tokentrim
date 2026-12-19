import { describe, expect, it } from "vitest";
import { ASSUMPTIONS, analyzeLine, analyzeWorkload, baselineCost, lineCost, tiers } from "./engine";
import { MODELS, getModel, priceAt } from "./pricing";
import type { WorkloadLine } from "./types";

const DATE = "2026-12-17";
const base = (over: Partial<WorkloadLine> = {}): WorkloadLine => ({
  id: "l1",
  modelId: "claude-sonnet-5-5",
  requestsPerMonth: 10_000,
  inputTokens: 1000,
  outputTokens: 500,
  task: "chat",
  quality: "good_enough",
  repeatedPrefixShare: 0,
  batchableShare: 0,
  ...over,
});

describe("cost engine: baseline and levers", () => {
  it("computes the current monthly cost from list prices", () => {
    // 10,000 * (1000*$2 + 500*$10) / 1e6 = $70
    expect(baselineCost(base(), DATE)).toBeCloseTo(70, 6);
  });

  it("applies batch pricing only to the batchable share", () => {
    const m = getModel("claude-sonnet-5-5");
    const none = lineCost(m, base({ batchableShare: 1 }), 1, { batch: false, cache: false });
    const all = lineCost(m, base({ batchableShare: 1 }), 1, { batch: true, cache: false });
    const half = lineCost(m, base({ batchableShare: 0.5 }), 1, { batch: true, cache: false });
    expect(all).toBeCloseTo(none * 0.5, 6);
    expect(half).toBeCloseTo(none * 0.75, 6);
    expect(lineCost(m, base({ batchableShare: 0 }), 1, { batch: true, cache: false })).toBeCloseTo(none, 6);
  });

  it("prices caching with the provider's real read and write rates", () => {
    // cachedEff = 0.9*0.1 + 0.1*(2*1.25) = 0.34 ; 10,000*(1000*(0.5*2+0.5*0.34)+500*10)/1e6 = 61.7
    const m = getModel("claude-sonnet-5-5");
    const cost = lineCost(m, base({ repeatedPrefixShare: 0.5 }), 1, { batch: false, cache: true });
    expect(cost).toBeCloseTo(61.7, 6);
  });

  it("does not stack caching on batch for providers that say it does not stack", () => {
    const m = getModel("gpt-oss-120b");
    const line = base({ modelId: "gpt-oss-120b", batchableShare: 1, repeatedPrefixShare: 0.5 });
    const batchOnly = lineCost(m, line, 1, { batch: true, cache: false });
    const both = lineCost(m, line, 1, { batch: true, cache: true });
    expect(both).toBeCloseTo(batchOnly, 6);
  });

  it("applies scheduled price changes by date (Gemini 3.8 Flash doubles on 2027-01-01)", () => {
    const m = getModel("gemini-3.8-flash");
    expect(priceAt(m, "2026-12-31").input).toBe(0.75);
    expect(priceAt(m, "2027-01-01").input).toBe(1.5);
    expect(priceAt(m, "2027-01-01").cachedInput).toBe(0.15);
  });
});

describe("cost engine: levers are not double-counted", () => {
  const line = base({
    modelId: "gpt-6.3-astra",
    requestsPerMonth: 1_000_000,
    inputTokens: 2000,
    outputTokens: 100,
    task: "classification",
    quality: "cheapest",
    repeatedPrefixShare: 0.8,
    batchableShare: 0.5,
  });

  it("lever savings plus optimised cost equal the baseline exactly", () => {
    const r = analyzeLine(line, DATE);
    const l = r.levers;
    const total = l.downgrade + l.routing + l.batch + l.caching + l.committed + r.optimizedMonthly;
    expect(total).toBeCloseTo(r.currentMonthly, 6);
  });

  it("prices caching on the recommended model, not the one being replaced", () => {
    const r = analyzeLine(line, DATE);
    expect(r.plan.kind).toBe("downgrade");
    const target = getModel(r.plan.parts[0].modelId);
    const current = getModel(line.modelId);
    const onTarget = lineCost(target, line, 1, { batch: true, cache: false }) - lineCost(target, line, 1, { batch: true, cache: true });
    const onCurrent = lineCost(current, line, 1, { batch: true, cache: false }) - lineCost(current, line, 1, { batch: true, cache: true });
    expect(r.levers.caching).toBeCloseTo(onTarget, 6);
    expect(r.levers.caching).toBeLessThan(onCurrent);
  });

  it("applies the committed discount to spend left after the other levers", () => {
    const r = analyzeLine(line, DATE);
    const afterOthers = r.currentMonthly - r.levers.downgrade - r.levers.routing - r.levers.batch - r.levers.caching;
    expect(r.levers.committed).toBeCloseTo(afterOthers * ASSUMPTIONS.committedDiscount, 6);
    expect(r.optimizedMonthly).toBeCloseTo(afterOthers * (1 - ASSUMPTIONS.committedDiscount), 6);
  });
});

describe("cost engine: recommendations", () => {
  it("never moves a must-stay-frontier line off the frontier set or routes it", () => {
    const r = analyzeLine(base({ modelId: "claude-fable-5-2", task: "agentic", quality: "frontier" }), DATE);
    expect(r.plan.kind).not.toBe("routing");
    for (const p of r.plan.parts) expect(tiers.frontier).toContain(p.modelId);
  });

  it("downgrades a cheapest-that-works classification job to a model that meets the tier", () => {
    const r = analyzeLine(base({ modelId: "claude-fable-5-2", task: "classification", quality: "cheapest" }), DATE);
    const min = tiers.tierRank[tiers.minTier.classification.cheapest];
    expect(r.plan.kind).toBe("downgrade");
    expect(tiers.tierRank[getModel(r.plan.parts[0].modelId).tier]).toBeGreaterThanOrEqual(min);
    expect(r.optimizedMonthly).toBeLessThan(r.currentMonthly);
  });

  it("reports honestly low savings for an already efficient setup", () => {
    const report = analyzeWorkload(
      [base({ modelId: "mistral-5-nano", requestsPerMonth: 100_000, inputTokens: 500, outputTokens: 200, task: "classification", quality: "cheapest" })],
      DATE,
    );
    expect(report.lines[0].plan.kind).toBe("stay");
    expect(report.totals.savingsMonthly).toBeLessThan(ASSUMPTIONS.lowSavingsUsd);
    expect(report.verdict).toBe("low");
  });

  it("flags a large saving as a Meterline lead", () => {
    const report = analyzeWorkload(
      [base({ modelId: "claude-fable-5-2", requestsPerMonth: 5_000_000, inputTokens: 3000, outputTokens: 400, task: "classification", quality: "cheapest" })],
      DATE,
    );
    expect(report.totals.savingsMonthly).toBeGreaterThan(ASSUMPTIONS.highSavingsUsd);
    expect(report.verdict).toBe("meterline");
    expect(report.totals.savingsAnnual).toBeCloseTo(report.totals.savingsMonthly * 12, 6);
  });

  it("returns at most three model options per line", () => {
    const r = analyzeLine(base({ modelId: "gpt-6.3-astra", task: "chat", quality: "good_enough" }), DATE);
    expect(r.options.length).toBeGreaterThan(0);
    expect(r.options.length).toBeLessThanOrEqual(3);
  });
});

describe("price data integrity", () => {
  it("every model has an official source URL and a check date", () => {
    for (const m of MODELS) {
      expect(m.source.startsWith("https://")).toBe(true);
      expect(m.checked).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });
});
