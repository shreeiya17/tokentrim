import { describe, expect, it } from "vitest";
import { parseIntakeOutput } from "./workload";

const validLine = {
  modelId: "gpt-6.3-astra",
  requestsPerMonth: 40000,
  inputTokens: 3000,
  outputTokens: 400,
  task: "chat",
  quality: "good_enough",
  repeatedPrefixShare: 0.6,
  batchableShare: 0,
  inferredFields: ["inputTokens", "repeatedPrefixShare"],
};

describe("intake output validation", () => {
  it("accepts well-formed output, including JSON wrapped in code fences", () => {
    const json = JSON.stringify({ lines: [validLine] });
    expect(parseIntakeOutput(json).ok).toBe(true);
    expect(parseIntakeOutput("```json\n" + json + "\n```").ok).toBe(true);
  });

  it("rejects an unknown model id and out-of-range shares", () => {
    const badModel = parseIntakeOutput(JSON.stringify({ lines: [{ ...validLine, modelId: "gpt-4-turbo-imaginary" }] }));
    const badShare = parseIntakeOutput(JSON.stringify({ lines: [{ ...validLine, batchableShare: 1.5 }] }));
    expect(badModel.ok).toBe(false);
    expect(badShare.ok).toBe(false);
  });

  it("rejects negative or zero token counts and an empty lines array", () => {
    expect(parseIntakeOutput(JSON.stringify({ lines: [{ ...validLine, inputTokens: -5 }] })).ok).toBe(false);
    expect(parseIntakeOutput(JSON.stringify({ lines: [] })).ok).toBe(false);
  });

  it("returns an error instead of throwing on invalid JSON", () => {
    const r = parseIntakeOutput("Sure! Here is your workload: ...");
    expect(r.ok).toBe(false);
  });
});
