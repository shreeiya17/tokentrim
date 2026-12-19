export type Provider = "anthropic" | "openai" | "google" | "mistral" | "deepseek" | "groq";
export type Tier = "small" | "mid" | "flagship";
export type TaskType = "chat" | "classification" | "summarisation" | "code" | "rag" | "agentic";
export type Quality = "frontier" | "good_enough" | "cheapest";

export interface PriceStep {
  from: string;
  input?: number;
  output?: number;
  cachedInput?: number;
}

export interface ModelPrice {
  provider: Provider;
  id: string;
  name: string;
  tier: Tier;
  role: "flagship" | "mid" | "smallest";
  index: number | null;
  tierEvidence: "benchmark" | "judgment";
  input: number;
  output: number;
  cachedInput: number | null;
  cacheWriteMultiplier: number | null;
  batchDiscount: number | null;
  cacheStacksWithBatch: boolean | null;
  source: string;
  checked: string;
  schedule?: PriceStep[];
  notes?: string;
}

export interface TiersConfig {
  tierRank: Record<Tier, number>;
  frontier: string[];
  minTier: Record<TaskType, Record<Quality, Tier>>;
}

export interface WorkloadLine {
  id: string;
  modelId: string;
  requestsPerMonth: number;
  inputTokens: number;
  outputTokens: number;
  task: TaskType;
  quality: Quality;
  repeatedPrefixShare: number;
  batchableShare: number;
}

export interface LeverOptions {
  batch: boolean;
  cache: boolean;
}

export interface PlanPart {
  modelId: string;
  share: number;
}

export interface Plan {
  kind: "stay" | "downgrade" | "routing";
  parts: PlanPart[];
}

export interface LeverSavings {
  downgrade: number;
  routing: number;
  batch: number;
  caching: number;
  committed: number;
}

export interface ModelOption {
  modelId: string;
  name: string;
  tier: Tier;
  monthlyCost: number;
  tradeoff: string;
}

export interface LineResult {
  lineId: string;
  currentModelId: string;
  currentMonthly: number;
  plan: Plan;
  levers: LeverSavings;
  optimizedMonthly: number;
  savingsMonthly: number;
  reason: string;
  options: ModelOption[];
}

export type Verdict = "meterline" | "standard" | "low";

export interface Report {
  date: string;
  lines: LineResult[];
  totals: {
    currentMonthly: number;
    optimizedMonthly: number;
    savingsMonthly: number;
    savingsAnnual: number;
    levers: LeverSavings;
  };
  verdict: Verdict;
}
