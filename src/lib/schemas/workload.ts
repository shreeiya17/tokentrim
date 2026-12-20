import { z } from "zod";
import { MODELS } from "../engine/pricing";

const MODEL_IDS = new Set(MODELS.map((m) => m.id));

/** The strict shape every workload line must have before any cost is calculated. */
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

function stripFences(raw: string): string {
  return raw.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
}

const issueText = (error: z.ZodError) => error.issues.map((i) => `${i.path.join(".") || "root"}: ${i.message}`).join("; ");

/** Parses text into strictly validated workload lines. Never throws. */
export function parseIntakeOutput(raw: string): IntakeParseResult {
  let json: unknown;
  try {
    json = JSON.parse(stripFences(raw));
  } catch {
    return { ok: false, error: "Model output was not valid JSON" };
  }
  const parsed = intakeSchema.safeParse(json);
  if (!parsed.success) return { ok: false, error: issueText(parsed.error) };
  return { ok: true, data: parsed.data };
}

/** What the LLM is allowed to return: loose, with every field optional. Defaults are added later, in code. */
export const rawIntakeLineSchema = z.object({
  label: z.string().max(80).nullish(),
  provider: z.string().nullish(),
  modelId: z.string().nullish(),
  requestsPerMonth: z.number().nullish(),
  inputTokens: z.number().nullish(),
  outputTokens: z.number().nullish(),
  task: z.string().nullish(),
  quality: z.string().nullish(),
  repeatedPrefixShare: z.number().nullish(),
  batchableShare: z.number().nullish(),
});
export const rawIntakeSchema = z.object({ lines: z.array(rawIntakeLineSchema).max(10) });
export type RawIntakeLine = z.infer<typeof rawIntakeLineSchema>;

/** Checks the structure of the model's reply. Never throws. */
export function parseRawIntake(raw: string): { ok: true; lines: RawIntakeLine[] } | { ok: false; error: string } {
  let json: unknown;
  try {
    json = JSON.parse(stripFences(raw));
  } catch {
    return { ok: false, error: "Model output was not valid JSON" };
  }
  const parsed = rawIntakeSchema.safeParse(json);
  if (!parsed.success) return { ok: false, error: issueText(parsed.error) };
  return { ok: true, lines: parsed.data.lines };
}
