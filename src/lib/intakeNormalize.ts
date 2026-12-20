import { MODELS } from "./engine/pricing";
import type { Quality, TaskType } from "./engine/types";
import type { IntakeOutput, RawIntakeLine } from "./schemas/workload";

type Line = IntakeOutput["lines"][number];

/** Typical token counts used when the user does not give them. Every use is shown to the user as an estimate. */
export const TASK_DEFAULTS: Record<TaskType, { input: number; output: number }> = {
  chat: { input: 2000, output: 300 },
  classification: { input: 500, output: 20 },
  summarisation: { input: 4000, output: 400 },
  code: { input: 3000, output: 800 },
  rag: { input: 4000, output: 400 },
  agentic: { input: 6000, output: 1000 },
};

const TASKS = Object.keys(TASK_DEFAULTS) as TaskType[];
const QUALITIES: Quality[] = ["frontier", "good_enough", "cheapest"];
const MODEL_IDS = new Set(MODELS.map((m) => m.id));
const FALLBACK_MODEL = "gpt-6.2-sol";

const positiveInt = (n: number | null | undefined) => (typeof n === "number" && Number.isFinite(n) && n >= 1 ? Math.round(n) : null);
const share = (n: number | null | undefined) => (typeof n === "number" && n >= 0 && n <= 1 ? n : null);

function providerDefault(provider: string | null | undefined): string | null {
  const m = MODELS.find((x) => x.provider === provider && x.role === "mid") ?? MODELS.find((x) => x.provider === provider);
  return m ? m.id : null;
}

/**
 * Turns what the model extracted into a complete workload line. Anything the model left out, or got wrong,
 * is filled with a documented default and listed in inferredFields. Returns null when there is no usable request count.
 */
export function normalizeLine(raw: RawIntakeLine): Line | null {
  const requests = positiveInt(raw.requestsPerMonth);
  if (requests === null) return null;

  const stated: string[] = ["requestsPerMonth"];
  const inferred: string[] = [];
  function take<T>(field: string, value: T | null, fallback: T): T {
    if (value !== null) {
      stated.push(field);
      return value;
    }
    inferred.push(field);
    return fallback;
  }

  const namedModel = raw.modelId && MODEL_IDS.has(raw.modelId) ? raw.modelId : null;
  const modelId = take("modelId", namedModel, providerDefault(raw.provider) ?? FALLBACK_MODEL);
  const task = take<TaskType>("task", TASKS.find((t) => t === raw.task) ?? null, "chat");
  const inputTokens = take("inputTokens", positiveInt(raw.inputTokens), TASK_DEFAULTS[task].input);
  const outputTokens = take("outputTokens", positiveInt(raw.outputTokens), TASK_DEFAULTS[task].output);
  const quality = take<Quality>("quality", QUALITIES.find((q) => q === raw.quality) ?? null, "good_enough");
  const repeatedPrefixShare = take("repeatedPrefixShare", share(raw.repeatedPrefixShare), 0);
  const batchableShare = take("batchableShare", share(raw.batchableShare), 0);

  return {
    label: raw.label ?? undefined,
    modelId,
    requestsPerMonth: requests,
    inputTokens,
    outputTokens,
    task,
    quality,
    repeatedPrefixShare,
    batchableShare,
    statedFields: stated,
    inferredFields: inferred,
  };
}
