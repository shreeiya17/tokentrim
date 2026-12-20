import { z } from "zod";
import { MODELS } from "../engine/pricing";

const MODEL_IDS = new Set(MODELS.map((m) => m.id));

export const intakeLineSchema = z.object({
  label: z.string().max(80).optional(),
  modelId: z.string().refine((id) => MODEL_IDS.has(id), { message: "unknown model id" }),
  requestsPerMonth: z.number().int().positive().max(10_000_000_000),
  inputTokens: z.number().int().positive().max(2_000_000),
  outputTokens: z.number().int().positive().max(1_000_000),
  task: z.enum(["chat", "classification", "summarisation", "code", "rag", "agentic"]),
  quality: z.enum(["frontier", "good_enough", "cheapest"]),
  repeatedPrefixShare: z.number().min(0).max(1),
  batchableShare: z.number().min(0).max(1),
  statedFields: z.array(z.string()).default([]),
  inferredFields: z.array(z.string()).default([]),
});

export const intakeSchema = z.object({
  lines: z.array(intakeLineSchema).min(1).max(10),
});

export type IntakeOutput = z.infer<typeof intakeSchema>;
export type IntakeParseResult = { ok: true; data: IntakeOutput } | { ok: false; error: string };

/** Parses raw LLM text into validated workload lines. Never throws; callers fall back to the manual form on { ok: false }. */
export function parseIntakeOutput(raw: string): IntakeParseResult {
  const text = raw.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    return { ok: false, error: "Model output was not valid JSON" };
  }
  const parsed = intakeSchema.safeParse(json);
  if (!parsed.success) {
    const msg = parsed.error.issues.map((i) => `${i.path.join(".") || "root"}: ${i.message}`).join("; ");
    return { ok: false, error: msg };
  }
  return { ok: true, data: parsed.data };
}

/** True when the model answered with an empty list of lines, meaning it found no workload in the text. */
export function isEmptyIntake(raw: string): boolean {
  const text = raw.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
  try {
    const value = JSON.parse(text) as { lines?: unknown };
    return Array.isArray(value.lines) && value.lines.length === 0;
  } catch {
    return false;
  }
}
