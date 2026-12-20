import { describe, expect, it } from "vitest";
import { parseIntakeOutput, parseRawIntake } from "./workload";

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

describe("intake output validation (strict)", () => {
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
    expect(parseIntakeOutput("Sure! Here is your workload: ...").ok).toBe(false);
  });
});

describe("intake output validation (model reply structure)", () => {
  it("accepts a reply with missing optional fields and null values", () => {
    const r = parseRawIntake('```json\n{"lines":[{"requestsPerMonth":3000,"task":null}]}\n```');
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.lines[0].requestsPerMonth).toBe(3000);
  });

  it("rejects a reply that is not JSON or does not have a lines array", () => {
    expect(parseRawIntake("I think you use about 3000 requests").ok).toBe(false);
    expect(parseRawIntake('{"workload":"chat"}').ok).toBe(false);
    expect(parseRawIntake('{"lines":[{"requestsPerMonth":"many"}]}').ok).toBe(false);
  });
});
