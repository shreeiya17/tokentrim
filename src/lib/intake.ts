import { MAX_INTAKE_CHARS } from "./constants";
import { getModel } from "./engine/pricing";
import { buildSystemPrompt } from "./intakePrompt";
import { reserveSpend, settleSpend, type Store } from "./limits";
import { isEmptyIntake, parseIntakeOutput, type IntakeOutput } from "./schemas/workload";

export const INTAKE_MODEL = "openai/gpt-oss-20b";
const PRICE_ID = "gpt-oss-20b";
/** Worst case for one call (about 1,500 prompt and 2,000 completion tokens), in micro-dollars. */
export const RESERVE_MICRO = 1500;

/** Every value the intake can fill. Anything the model does not list as stated is shown to the user as an estimate. */
export const INTAKE_FIELDS = ["modelId", "requestsPerMonth", "inputTokens", "outputTokens", "task", "quality", "repeatedPrefixShare", "batchableShare"] as const;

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

  if (isEmptyIntake(result.content)) return fail("no_workload");
  const parsed = parseIntakeOutput(result.content);
  if (!parsed.ok) {
    console.error("Intake output rejected:", parsed.error, result.content.slice(0, 300));
    return fail("invalid");
  }
  // The model only says what the user stated. Everything else is marked as an estimate here, in code,
  // so the model can never under-report its own guesses.
  const lines = parsed.data.lines.map((l) => ({
    ...l,
    inferredFields: INTAKE_FIELDS.filter((f) => !l.statedFields.includes(f)) as string[],
  }));
  return { ok: true, lines };
}
