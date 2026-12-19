"use client";

import { useEffect, useState } from "react";
import { analyzeWorkload } from "../lib/engine/engine";
import { MODELS } from "../lib/engine/pricing";
import type { Provider, Quality, TaskType, WorkloadLine } from "../lib/engine/types";
import { intakeLineSchema } from "../lib/schemas/workload";
import Results from "./Results";

const STORAGE_KEY = "tokentrim:v1";
const MAX_LINES = 10;

interface FormLine {
  id: string;
  modelId: string;
  requests: string;
  input: string;
  output: string;
  task: TaskType;
  quality: Quality;
  prefixPct: string;
  batchPct: string;
}

interface Saved {
  lines: FormLine[];
  asOf: string | null;
}

const PROVIDERS: Record<Provider, string> = {
  anthropic: "Anthropic",
  openai: "OpenAI",
  google: "Google (Gemini)",
  mistral: "Mistral",
  deepseek: "DeepSeek",
  groq: "Open-weight models on Groq",
};
const TASKS: Record<TaskType, string> = {
  chat: "Chat assistant",
  classification: "Classification or extraction",
  summarisation: "Summarisation",
  code: "Code generation",
  rag: "RAG or Q&A",
  agentic: "Agentic or multi-step",
};
const QUALITY: Record<Quality, string> = {
  frontier: "Must stay frontier",
  good_enough: "Good enough is fine",
  cheapest: "Cheapest that works",
};

const blankLine = (id: string): FormLine => ({
  id,
  modelId: "gpt-6.2-sol",
  requests: "",
  input: "",
  output: "",
  task: "chat",
  quality: "good_enough",
  prefixPct: "0",
  batchPct: "0",
});

const EXAMPLE: FormLine[] = [
  { id: "1", modelId: "gpt-6.3-astra", requests: "40000", input: "3500", output: "350", task: "chat", quality: "good_enough", prefixPct: "70", batchPct: "0" },
  { id: "2", modelId: "gpt-6.3-astra", requests: "200000", input: "600", output: "20", task: "classification", quality: "cheapest", prefixPct: "50", batchPct: "100" },
];

function load(): Saved {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<Saved>;
      if (Array.isArray(parsed.lines) && parsed.lines.length > 0) {
        return { lines: parsed.lines, asOf: typeof parsed.asOf === "string" ? parsed.asOf : null };
      }
    }
  } catch {
    /* ignore unreadable saved state */
  }
  return { lines: [blankLine("1")], asOf: null };
}

type Checked = { ok: true; line: WorkloadLine } | { ok: false; error: string };

function check(l: FormLine): Checked {
  const candidate = {
    modelId: l.modelId,
    requestsPerMonth: Number(l.requests),
    inputTokens: Number(l.input),
    outputTokens: Number(l.output),
    task: l.task,
    quality: l.quality,
    repeatedPrefixShare: Number(l.prefixPct) / 100,
    batchableShare: Number(l.batchPct) / 100,
  };
  const r = intakeLineSchema.safeParse(candidate);
  if (r.success) return { ok: true, line: { id: l.id, ...candidate } };
  const issue = r.error.issues[0];
  return { ok: false, error: issue ? `${String(issue.path[0] ?? "line")}: ${issue.message}` : "Check the values on this line" };
}

const inputClass = "mt-1 w-full rounded-md border border-slate-400 bg-white px-3 py-2 text-base focus:outline-2 focus:outline-emerald-700";

export default function WorkloadApp() {
  const [init] = useState(load);
  const [lines, setLines] = useState<FormLine[]>(init.lines);
  const [asOf, setAsOf] = useState<string | null>(init.asOf);
  const [showErrors, setShowErrors] = useState(false);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ lines, asOf } satisfies Saved));
    } catch {
      /* storage may be unavailable, the form still works */
    }
  }, [lines, asOf]);

  const checked = lines.map(check);
  const allValid = checked.every((c) => c.ok);
  const report = asOf && allValid ? analyzeWorkload(checked.flatMap((c) => (c.ok ? [c.line] : [])), asOf) : null;

  const update = (id: string, patch: Partial<FormLine>) => setLines((ls) => ls.map((l) => (l.id === id ? { ...l, ...patch } : l)));
  const addLine = () =>
    setLines((ls) => (ls.length >= MAX_LINES ? ls : [...ls, blankLine(String(Math.max(0, ...ls.map((l) => Number(l.id) || 0)) + 1))]));
  const removeLine = (id: string) => setLines((ls) => (ls.length > 1 ? ls.filter((l) => l.id !== id) : ls));

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setShowErrors(true);
    if (!allValid) return;
    setAsOf(new Date().toISOString().slice(0, 10));
    window.setTimeout(() => document.getElementById("results")?.focus(), 50);
  };

  return (
    <div>
      <form onSubmit={onSubmit} noValidate aria-label="Describe your LLM workload">
        <h2 className="text-2xl font-bold">Your workload</h2>
        <p className="mt-1 text-slate-700">Add one line for each way you call an LLM. Your entries are saved in this browser, so a reload will not lose them.</p>

        <div className="mt-6 space-y-6">
          {lines.map((l, i) => {
            const c = checked[i];
            return (
              <fieldset key={l.id} className="rounded-xl border border-slate-300 bg-white p-4 sm:p-6">
                <legend className="px-2 text-base font-semibold">Workload line {i + 1}</legend>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <label htmlFor={`m-${l.id}`} className="font-medium">Current provider and model</label>
                    <select id={`m-${l.id}`} className={inputClass} value={l.modelId} onChange={(e) => update(l.id, { modelId: e.target.value })}>
                      {(Object.keys(PROVIDERS) as Provider[]).map((p) => (
                        <optgroup key={p} label={PROVIDERS[p]}>
                          {MODELS.filter((m) => m.provider === p).map((m) => (
                            <option key={m.id} value={m.id}>{m.name}</option>
                          ))}
                        </optgroup>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor={`r-${l.id}`} className="font-medium">Requests per month</label>
                    <input id={`r-${l.id}`} className={inputClass} type="number" inputMode="numeric" min={1} value={l.requests} onChange={(e) => update(l.id, { requests: e.target.value })} placeholder="40000" />
                  </div>
                  <div>
                    <label htmlFor={`t-${l.id}`} className="font-medium">Task type</label>
                    <select id={`t-${l.id}`} className={inputClass} value={l.task} onChange={(e) => update(l.id, { task: e.target.value as TaskType })}>
                      {(Object.keys(TASKS) as TaskType[]).map((k) => <option key={k} value={k}>{TASKS[k]}</option>)}
                    </select>
                  </div>
                  <div>
                    <label htmlFor={`i-${l.id}`} className="font-medium">Average input tokens per request</label>
                    <input id={`i-${l.id}`} className={inputClass} type="number" inputMode="numeric" min={1} value={l.input} onChange={(e) => update(l.id, { input: e.target.value })} placeholder="3000" />
                  </div>
                  <div>
                    <label htmlFor={`o-${l.id}`} className="font-medium">Average output tokens per request</label>
                    <input id={`o-${l.id}`} className={inputClass} type="number" inputMode="numeric" min={1} value={l.output} onChange={(e) => update(l.id, { output: e.target.value })} placeholder="400" />
                  </div>
                  <div className="sm:col-span-2">
                    <label htmlFor={`q-${l.id}`} className="font-medium">Quality requirement</label>
                    <select id={`q-${l.id}`} className={inputClass} value={l.quality} onChange={(e) => update(l.id, { quality: e.target.value as Quality })}>
                      {(Object.keys(QUALITY) as Quality[]).map((k) => <option key={k} value={k}>{QUALITY[k]}</option>)}
                    </select>
                  </div>
                  <div>
                    <label htmlFor={`p-${l.id}`} className="font-medium">Repeated prefix share of input (%)</label>
                    <input id={`p-${l.id}`} aria-describedby={`ph-${l.id}`} className={inputClass} type="number" inputMode="numeric" min={0} max={100} value={l.prefixPct} onChange={(e) => update(l.id, { prefixPct: e.target.value })} />
                    <p id={`ph-${l.id}`} className="mt-1 text-sm text-slate-600">System prompt or shared context that is identical across requests. Used for caching.</p>
                  </div>
                  <div>
                    <label htmlFor={`b-${l.id}`} className="font-medium">Requests that can wait 24 hours (%)</label>
                    <input id={`b-${l.id}`} aria-describedby={`bh-${l.id}`} className={inputClass} type="number" inputMode="numeric" min={0} max={100} value={l.batchPct} onChange={(e) => update(l.id, { batchPct: e.target.value })} />
                    <p id={`bh-${l.id}`} className="mt-1 text-sm text-slate-600">Nightly or background jobs. Used for batch pricing.</p>
                  </div>
                </div>
                {showErrors && !c.ok && <p role="alert" className="mt-4 rounded-md bg-red-50 p-3 text-red-800">Please check this line. {c.error}</p>}
                {lines.length > 1 && (
                  <button type="button" onClick={() => removeLine(l.id)} className="mt-4 text-sm font-medium text-red-800 underline">Remove line {i + 1}</button>
                )}
              </fieldset>
            );
          })}
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <button type="button" onClick={addLine} disabled={lines.length >= MAX_LINES} className="rounded-md border border-slate-500 bg-white px-4 py-2 font-medium hover:bg-slate-100 disabled:opacity-50">Add another line</button>
          <button type="button" onClick={() => { setLines(EXAMPLE); setAsOf(null); setShowErrors(false); }} className="rounded-md border border-slate-500 bg-white px-4 py-2 font-medium hover:bg-slate-100">Load an example</button>
          <button type="button" onClick={() => { setLines([blankLine("1")]); setAsOf(null); setShowErrors(false); }} className="px-2 py-2 text-sm font-medium text-slate-700 underline">Start over</button>
          <button type="submit" className="ml-auto rounded-md bg-emerald-800 px-6 py-3 text-lg font-semibold text-white hover:bg-emerald-900 focus:outline-2 focus:outline-offset-2 focus:outline-emerald-800">Calculate my savings</button>
        </div>
      </form>

      <section id="results" tabIndex={-1} aria-live="polite" className="mt-12 scroll-mt-6 focus:outline-none">
        {report ? <Results report={report} /> : null}
      </section>
    </div>
  );
}
