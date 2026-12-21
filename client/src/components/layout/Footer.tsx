export function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
        <div>
          <p className="text-sm font-semibold text-slate-900">LLM Cost Optimizer</p>
          <p className="mt-0.5 text-xs text-slate-500">
            Analytical workload modeling from usage statistics — never inspects raw conversation logs.
          </p>
        </div>

        <div className="flex items-center gap-4 text-xs text-slate-500">
          <span>Estimate-based LLM Cost Analysis</span>
        </div>
      </div>
    </footer>
  );
}
