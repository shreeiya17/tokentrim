import raw from "../../data/models.json";
import type { ModelPrice } from "./types";

export const MODELS = raw as unknown as ModelPrice[];

export function getModel(id: string): ModelPrice {
  const m = MODELS.find((x) => x.id === id);
  if (!m) throw new Error(`Unknown model id: ${id}`);
  return m;
}

/** Returns the model with any scheduled price change applied for the given ISO date (YYYY-MM-DD). */
export function priceAt(model: ModelPrice, date: string): ModelPrice {
  let out: ModelPrice = { ...model };
  const steps = [...(model.schedule ?? [])].sort((a, b) => a.from.localeCompare(b.from));
  for (const s of steps) {
    if (s.from <= date) {
      out = {
        ...out,
        input: s.input ?? out.input,
        output: s.output ?? out.output,
        cachedInput: s.cachedInput ?? out.cachedInput,
      };
    }
  }
  return out;
}
