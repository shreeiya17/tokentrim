import WorkloadLoader from "../components/WorkloadLoader";

export default function Home() {
  return (
    <main className="mx-auto max-w-4xl px-4 py-10 sm:py-14">
      <header className="mb-10">
        <p className="text-sm font-semibold uppercase tracking-wide text-emerald-800">TokenTrim</p>
        <h1 className="mt-2 text-3xl font-bold leading-tight sm:text-5xl">See how much cheaper your LLM bill could be</h1>
        <p className="mt-4 max-w-2xl text-lg text-slate-700">
          Describe your workload, get an instant cost breakdown, and see which cheaper models, caching and batch pricing would save you money.
        </p>
      </header>
      <WorkloadLoader />
      <footer className="mt-16 border-t border-slate-200 pt-6 text-sm text-slate-600">
        Prices come from each provider&rsquo;s official pricing page. TokenTrim is a free tool by Meterline, a fictional company created for an assignment.
      </footer>
    </main>
  );
}
