import { MAX_INTAKE_CHARS } from "./constants";
import { getModel } from "./engine/pricing";
import { buildSystemPrompt } from "./intakePrompt";
import { normalizeLine } from "./intakeNormalize";
import { reserveSpend, settleSpend, type Store } from "./limits";
import { intakeSchema, parseRawIntake, type IntakeOutput } from "./schemas/workload";

export const INTAKE_MODEL = "openai/gpt-oss-20b";
const PRICE_ID = "gpt-oss-20b";
/** Worst case for one call (about 1,500 prompt and 2,000 completion tokens), in micro-dollars. */
export const RESERVE_MICRO = 1500;

export interface LlmResult {
  content: string;
  promptTokens: number;
  completionTokens: number;
}
export type CallLlm = (system: string, user: string) => Promise<LlmResult>;

export type IntakeFailure = "empty" | "too_long" | "cap" | "llm_error" | "invalid" | "no_workload";
export type IntakeResult = { ok: true; lines: IntakeOutput["lines"] } | { ok: false; reason: IntakeFailure; message: string };

const MESSAGES: Record<IntakeFailure, string> = {
  empty: "Please describe your workload first.",
  too_long: `Please keep the description under ${MAX_INTAKE_CHARS} characters.`,
  cap: "The AI helper has reached its daily limit. Please fill in the form below by hand.",
  llm_error: "The AI helper did not respond in time. Please fill in the form below by hand.",
  invalid: "The AI helper returned something we could not use. Please fill in the form below by hand.",
  no_workload: "We could not find a workload in that text. Add the model, how many requests and what the task is, or fill in the form below by hand.",
};
const fail = (reason: IntakeFailure): IntakeResult => ({ ok: false, reason, message: MESSAGES[reason] });

/**
 * Pipeline: spend check, model call, structure check, defaults added in code, strict validation.
 * The model only extracts what the user said. Code fills the gaps and marks them as estimates.
 */
export async function runIntake(text: string, deps: { store: Store; callLlm: CallLlm; capMicro: number }): Promise<IntakeResult> {
  const trimmed = text.trim();
  if (!trimmed) return fail("empty");
  if (trimmed.length > MAX_INTAKE_CHARS) return fail("too_long");
  if (!(await reserveSpend(deps.store, deps.capMicro, RESERVE_MICRO))) return fail("cap");

  let result: LlmResult;
  try {
    result = await deps.callLlm(buildSystemPrompt(), `Workload description:\n${trimmed}`);
  } catch (err) {
    console.error("Intake LLM call failed:", err);
    // The reservation stays in place: a call that failed after leaving our server may still have been billed.
    return fail("llm_error");
  }

  const price = getModel(PRICE_ID);
  const used = result.promptTokens + result.completionTokens;
  const actual = used > 0 ? Math.ceil(result.promptTokens * price.input + result.completionTokens * price.output) : RESERVE_MICRO;
  await settleSpend(deps.store, RESERVE_MICRO, actual);

  const raw = parseRawIntake(result.content);
  if (!raw.ok) {
    console.error("Intake output rejected:", raw.error, result.content.slice(0, 300));
    return fail("invalid");
  }
  const lines = raw.lines.map(normalizeLine).filter((l): l is NonNullable<typeof l> => l !== null);
  if (lines.length === 0) return fail("no_workload");

  const checked = intakeSchema.safeParse({ lines });
  if (!checked.success) {
    console.error("Intake lines failed validation:", checked.error.issues[0]?.message);
    return fail("invalid");
  }
  return { ok: true, lines: checked.data.lines };
}
