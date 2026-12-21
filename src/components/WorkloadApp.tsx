"use client";

import { useEffect, useState } from "react";
import { INTAKE_UNAVAILABLE, MAX_INTAKE_CHARS } from "../lib/constants";
import { analyzeWorkload } from "../lib/engine/engine";
import { MODELS } from "../lib/engine/pricing";
import type { Provider, Quality, TaskType, WorkloadLine } from "../lib/engine/types";
import { intakeLineSchema, type IntakeOutput } from "../lib/schemas/workload";
import Results from "./Results";
import SaveReport from "./SaveReport";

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
  inferred: Record<string, string[]>;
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
// Maps the field names used by the AI intake to the form field names.
const KEYMAP: Record<string, string | undefined> = {
  modelId: "modelId",
  requestsPerMonth: "requests",
  inputTokens: "input",
  outputTokens: "output",
  task: "task",
  quality: "quality",
  repeatedPrefixShare: "prefixPct",
  batchableShare: "batchPct",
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
        return {
          lines: parsed.lines,
          asOf: typeof parsed.asOf === "string" ? parsed.asOf : null,
          inferred: parsed.inferred && typeof parsed.inferred === "object" ? parsed.inferred : {},
        };
      }
    }
  } catch {
    /* ignore unreadable saved state */
  }
  return { lines: [blankLine("1")], asOf: null, inferred: {} };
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

const baseInput = "mt-1 w-full rounded-md border px-3 py-2 text-base focus:outline-2 focus:outline-emerald-700";
const cls = (estimated: boolean) => `${baseInput} ${estimated ? "border-amber-600 bg-amber-50" : "border-slate-400 bg-white"}`;

function Field(props: { id: string; label: string; hint?: string; estimated?: boolean; className?: string; children: React.ReactNode }) {
  return (
    <div className={props.className}>
      <label htmlFor={props.id} className="font-medium">
        {props.label}
        {props.estimated && <span className="ml-2 rounded bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-900">Estimated, please check</span>}
      </label>
      {props.children}
      {props.hint && <p id={`${props.id}-hint`} className="mt-1 text-sm text-slate-600">{props.hint}</p>}
    </div>
  );
}

export default function WorkloadApp() {
  const [init] = useState(load);
  const [lines, setLines] = useState<FormLine[]>(init.lines);
  const [asOf, setAsOf] = useState<string | null>(init.asOf);
  const [inferred, setInferred] = useState<Record<string, string[]>>(init.inferred);
  const [showErrors, setShowErrors] = useState(false);
  const [intakeText, setIntakeText] = useState("");
  const [intakeBusy, setIntakeBusy] = useState(false);
  const [intakeMsg, setIntakeMsg] = useState("");
  const [intakeOk, setIntakeOk] = useState(true);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ lines, asOf, inferred } satisfies Saved));
    } catch {
      /* storage may be unavailable, the form still works */
    }
  }, [lines, asOf, inferred]);

  const checked = lines.map(check);
  const allValid = checked.every((c) => c.ok);
  const validLines = checked.flatMap((c) => (c.ok ? [c.line] : []));
  const report = asOf && allValid ? analyzeWorkload(validLines, asOf) : null;
  const est = (id: string, key: string) => inferred[id]?.includes(key) ?? false;

  const update = (id: string, patch: Partial<FormLine>) => {
    setLines((ls) => ls.map((l) => (l.id === id ? { ...l, ...patch } : l)));
    setInferred((prev) => (prev[id] ? { ...prev, [id]: prev[id].filter((k) => !(k in patch)) } : prev));
  };
  const addLine = () => setLines((ls) => (ls.length >= MAX_LINES ? ls : [...ls, blankLine(String(Math.max(0, ...ls.map((l) => Number(l.id) || 0)) + 1))]));
  const removeLine = (id: string) => setLines((ls) => (ls.length > 1 ? ls.filter((l) => l.id !== id) : ls));
  const reset = (next: FormLine[]) => {
    setLines(next);
    setAsOf(null);
    setInferred({});
    setShowErrors(false);
  };

  async function fillFromText() {
    setIntakeBusy(true);
    setIntakeMsg("");
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 20000);
    try {
      const res = await fetch("/api/intake", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ text: intakeText }),
        signal: controller.signal,
      });
      const data = (await res.json()) as { ok: boolean; lines?: IntakeOutput["lines"]; message?: string };
      if (data.ok && data.lines) {
        const mapped = data.lines.map(
          (l, i): FormLine => ({
            id: String(i + 1),
            modelId: l.modelId,
            requests: String(l.requestsPerMonth),
            input: String(l.inputTokens),
            output: String(l.outputTokens),
            task: l.task,
            quality: l.quality,
            prefixPct: String(Math.round(l.repeatedPrefixShare * 100)),
            batchPct: String(Math.round(l.batchableShare * 100)),
          }),
        );
        const marks: Record<string, string[]> = {};
        data.lines.forEach((l, i) => {
          marks[String(i + 1)] = l.inferredFields.map((f) => KEYMAP[f]).filter((k): k is string => Boolean(k));
        });
        setLines(mapped);
        setAsOf(null);
        setInferred(marks);
        setShowErrors(false);
        setIntakeOk(true);
        setIntakeMsg("We filled in the form below. Check every value, especially the ones marked Estimated, then calculate.");
      } else {
        setIntakeOk(false);
        setIntakeMsg(`${data.message ?? INTAKE_UNAVAILABLE} Your form below was not changed.`);
      }
    } catch {
      setIntakeOk(false);
      setIntakeMsg(`${INTAKE_UNAVAILABLE} Your form below was not changed.`);
    } finally {
      window.clearTimeout(timer);
      setIntakeBusy(false);
    }
  }

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setShowErrors(true);
    if (!allValid) return;
    setAsOf(new Date().toISOString().slice(0, 10));
    window.setTimeout(() => document.getElementById("results")?.focus(), 50);
  };

  return (
    <div>
      <section aria-labelledby="intake-h" className="mb-8 rounded-xl border border-slate-300 bg-white p-4 sm:p-6">
        <h2 id="intake-h" className="text-xl font-bold">Describe it in your own words</h2>
        <p className="mt-1 text-slate-700">Optional. We turn your description into the fields below, and you review everything before any cost is calculated.</p>
        <label htmlFor="intake-text" className="mt-4 block font-medium">Your workload</label>
        <textarea
          id="intake-text"
          rows={4}
          maxLength={MAX_INTAKE_CHARS}
          value={intakeText}
          onChange={(e) => setIntakeText(e.target.value)}
          placeholder="For example: We run a support bot on GPT-4-class models, about 40k chats a month, long system prompt, and a nightly job that tags 200k tickets."
          className={cls(false)}
        />
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <button type="button" onClick={fillFromText} disabled={intakeBusy || !intakeText.trim()} className="rounded-md bg-slate-900 px-5 py-2 font-semibold text-white hover:bg-slate-700 disabled:opacity-50">
            {intakeBusy ? "Reading your description..." : "Fill in the form for me"}
          </button>
          <span className="text-sm text-slate-600">{intakeText.length} of {MAX_INTAKE_CHARS} characters</span>
        </div>
        <div role="status" aria-live="polite">{intakeMsg ? <p className={intakeOk ? "mt-3 rounded-md bg-emerald-50 p-3 text-emerald-900" : "mt-3 rounded-md bg-amber-50 p-3 text-amber-900"}>{intakeMsg}</p> : null}</div>
      </section>

      <form onSubmit={onSubmit} noValidate aria-label="Describe your LLM workload">
        <h2 className="text-2xl font-bold">Your workload</h2>
        <p className="mt-1 text-slate-700">Add one line for each way you call an LLM. Your entries are saved in this browser, so a reload will not lose them. TokenTrim is for pay-per-token API usage. A flat subscription plan already has a fixed cost.</p>

        <div className="mt-6 space-y-6">
          {lines.map((l, i) => {
            const c = checked[i];
            return (
              <fieldset key={l.id} className="rounded-xl border border-slate-300 bg-white p-4 sm:p-6">
                <legend className="px-2 text-base font-semibold">Workload line {i + 1}</legend>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field id={`m-${l.id}`} label="Current provider and model" estimated={est(l.id, "modelId")} className="sm:col-span-2">
                    <select id={`m-${l.id}`} className={cls(est(l.id, "modelId"))} value={l.modelId} onChange={(e) => update(l.id, { modelId: e.target.value })}>
                      {(Object.keys(PROVIDERS) as Provider[]).map((p) => (
                        <optgroup key={p} label={PROVIDERS[p]}>
                          {MODELS.filter((m) => m.provider === p).map((m) => (
                            <option key={m.id} value={m.id}>{m.name}</option>
                          ))}
                        </optgroup>
                      ))}
                    </select>
                  </Field>
                  <Field id={`r-${l.id}`} label="Requests per month" estimated={est(l.id, "requests")}>
                    <input id={`r-${l.id}`} className={cls(est(l.id, "requests"))} type="number" inputMode="numeric" min={1} value={l.requests} onChange={(e) => update(l.id, { requests: e.target.value })} placeholder="40000" />
                  </Field>
                  <Field id={`t-${l.id}`} label="Task type" estimated={est(l.id, "task")}>
                    <select id={`t-${l.id}`} className={cls(est(l.id, "task"))} value={l.task} onChange={(e) => update(l.id, { task: e.target.value as TaskType })}>
                      {(Object.keys(TASKS) as TaskType[]).map((k) => <option key={k} value={k}>{TASKS[k]}</option>)}
                    </select>
                  </Field>
                  <Field id={`i-${l.id}`} label="Average input tokens per request" estimated={est(l.id, "input")}>
                    <input id={`i-${l.id}`} className={cls(est(l.id, "input"))} type="number" inputMode="numeric" min={1} value={l.input} onChange={(e) => update(l.id, { input: e.target.value })} placeholder="3000" />
                  </Field>
                  <Field id={`o-${l.id}`} label="Average output tokens per request" estimated={est(l.id, "output")}>
                    <input id={`o-${l.id}`} className={cls(est(l.id, "output"))} type="number" inputMode="numeric" min={1} value={l.output} onChange={(e) => update(l.id, { output: e.target.value })} placeholder="400" />
                  </Field>
                  <Field id={`q-${l.id}`} label="Quality requirement" estimated={est(l.id, "quality")} className="sm:col-span-2">
                    <select id={`q-${l.id}`} className={cls(est(l.id, "quality"))} value={l.quality} onChange={(e) => update(l.id, { quality: e.target.value as Quality })}>
                      {(Object.keys(QUALITY) as Quality[]).map((k) => <option key={k} value={k}>{QUALITY[k]}</option>)}
                    </select>
                  </Field>
                  <Field id={`p-${l.id}`} label="Repeated prefix share of input (%)" estimated={est(l.id, "prefixPct")} hint="System prompt or shared context that is identical across requests. Used for caching.">
                    <input id={`p-${l.id}`} aria-describedby={`p-${l.id}-hint`} className={cls(est(l.id, "prefixPct"))} type="number" inputMode="numeric" min={0} max={100} value={l.prefixPct} onChange={(e) => update(l.id, { prefixPct: e.target.value })} />
                  </Field>
                  <Field id={`b-${l.id}`} label="Requests that can wait 24 hours (%)" estimated={est(l.id, "batchPct")} hint="Nightly or background jobs. Used for batch pricing.">
                    <input id={`b-${l.id}`} aria-describedby={`b-${l.id}-hint`} className={cls(est(l.id, "batchPct"))} type="number" inputMode="numeric" min={0} max={100} value={l.batchPct} onChange={(e) => update(l.id, { batchPct: e.target.value })} />
                  </Field>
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
          <button type="button" onClick={() => reset(EXAMPLE)} className="rounded-md border border-slate-500 bg-white px-4 py-2 font-medium hover:bg-slate-100">Load an example</button>
          <button type="button" onClick={() => reset([blankLine("1")])} className="px-2 py-2 text-sm font-medium text-slate-700 underline">Start over</button>
          <button type="submit" className="ml-auto rounded-md bg-emerald-800 px-6 py-3 text-lg font-semibold text-white hover:bg-emerald-900 focus:outline-2 focus:outline-offset-2 focus:outline-emerald-800">Calculate my savings</button>
        </div>
      </form>

      <section id="results" tabIndex={-1} aria-live="polite" className="mt-12 scroll-mt-6 focus:outline-none">
        {report ? (
          <>
            <Results report={report} />
            <SaveReport key={JSON.stringify(validLines)} lines={validLines} verdict={report.verdict} />
          </>
        ) : null}
      </section>
    </div>
  );
}
