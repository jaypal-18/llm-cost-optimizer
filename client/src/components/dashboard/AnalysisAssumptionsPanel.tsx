import { RefreshCw, SlidersHorizontal } from 'lucide-react';
import type { AnalysisOptions } from '../../types/analysis';

interface AnalysisAssumptionsPanelProps {
  options: AnalysisOptions;
  isRecalculating: boolean;
  onChange: (next: AnalysisOptions) => void;
  onRecalculate: () => void;
}

export function AnalysisAssumptionsPanel({
  options,
  isRecalculating,
  onChange,
  onRecalculate,
}: AnalysisAssumptionsPanelProps) {
  const update = <K extends keyof AnalysisOptions>(key: K, value: AnalysisOptions[K]) => {
    onChange({
      ...options,
      [key]: value,
    });
  };

  return (
    <section
      aria-labelledby="assumptions-heading"
      className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
            <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <h2 id="assumptions-heading" className="text-sm font-semibold text-slate-900">
              Optimization Levers &amp; Assumptions
            </h2>
            <p className="text-xs text-slate-500">
              Adjust assumptions and recalculate. Strategies apply sequentially to prevent
              double-counting.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onRecalculate}
          disabled={isRecalculating}
          className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-2xs transition-colors hover:bg-indigo-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2 disabled:opacity-50"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${isRecalculating ? 'animate-spin' : ''}`}
            aria-hidden="true"
          />
          <span>{isRecalculating ? 'Recalculating...' : 'Apply & Recalculate'}</span>
        </button>
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {/* Step 1 */}
        <label className="flex cursor-pointer flex-col justify-between gap-2 rounded-lg border border-slate-200 p-3 text-xs transition-colors hover:border-slate-300">
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold text-slate-800">1. Model Right-Sizing</span>
            <input
              type="checkbox"
              checked={options.enableModelDowngrade}
              onChange={(e) => update('enableModelDowngrade', e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-600"
            />
          </div>
          <p className="text-slate-500">
            Switch to lower-cost model matching your quality tier.
          </p>
        </label>

        {/* Step 2 */}
        <div className="flex flex-col justify-between gap-2 rounded-lg border border-slate-200 p-3 text-xs">
          <label className="flex cursor-pointer items-center justify-between gap-2">
            <span className="font-semibold text-slate-800">2. Prompt Caching</span>
            <input
              type="checkbox"
              checked={options.enablePromptCaching}
              onChange={(e) => update('enablePromptCaching', e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-600"
            />
          </label>
          <div className="space-y-1">
            <div className="flex items-center justify-between text-slate-600">
              <label htmlFor="cache-hit-rate">Assumed hit rate</label>
              <span className="font-medium">{options.cacheHitRateAssumptionPercent}%</span>
            </div>
            <input
              id="cache-hit-rate"
              type="range"
              min={0}
              max={100}
              step={5}
              disabled={!options.enablePromptCaching}
              value={options.cacheHitRateAssumptionPercent}
              onChange={(e) => update('cacheHitRateAssumptionPercent', Number(e.target.value))}
              className="w-full accent-indigo-600 disabled:opacity-40"
            />
          </div>
        </div>

        {/* Step 3 */}
        <label className="flex cursor-pointer flex-col justify-between gap-2 rounded-lg border border-slate-200 p-3 text-xs transition-colors hover:border-slate-300">
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold text-slate-800">3. Batch Processing</span>
            <input
              type="checkbox"
              checked={options.enableBatchProcessing}
              onChange={(e) => update('enableBatchProcessing', e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-600"
            />
          </div>
          <p className="text-slate-500">
            Async 24h Batch API discount on eligible share (warns on live Chat).
          </p>
        </label>

        {/* Step 4 */}
        <div className="flex flex-col justify-between gap-2 rounded-lg border border-slate-200 p-3 text-xs">
          <label className="flex cursor-pointer items-center justify-between gap-2">
            <span className="font-semibold text-slate-800">4. Intelligent Routing</span>
            <input
              type="checkbox"
              checked={options.enableIntelligentRouting}
              onChange={(e) => update('enableIntelligentRouting', e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-600"
            />
          </label>
          <div className="space-y-1">
            <div className="flex items-center justify-between text-slate-600">
              <label htmlFor="routing-simple-pct">Simple traffic</label>
              <span className="font-medium">{options.routingSimpleTrafficPercent}%</span>
            </div>
            <input
              id="routing-simple-pct"
              type="range"
              min={0}
              max={100}
              step={5}
              disabled={!options.enableIntelligentRouting}
              value={options.routingSimpleTrafficPercent}
              onChange={(e) => update('routingSimpleTrafficPercent', Number(e.target.value))}
              className="w-full accent-indigo-600 disabled:opacity-40"
            />
            <p className="text-[11px] text-slate-400">Default 0% (user scenario)</p>
          </div>
        </div>

        {/* Step 5 - Meterline Assumption */}
        <div className="flex flex-col justify-between gap-2 rounded-lg border border-amber-200 bg-amber-50/40 p-3 text-xs">
          <label className="flex cursor-pointer items-center justify-between gap-2">
            <span className="font-semibold text-amber-950">5. Meterline Discount</span>
            <input
              type="checkbox"
              checked={options.enableCommittedCapacityDiscount}
              onChange={(e) => update('enableCommittedCapacityDiscount', e.target.checked)}
              className="h-4 w-4 rounded border-amber-400 text-amber-600 focus:ring-amber-600"
            />
          </label>
          <div className="space-y-1">
            <div className="flex items-center justify-between gap-2 text-amber-900">
              <label htmlFor="meterline-pct">Assignment assumption</label>
              <input
                id="meterline-pct"
                type="number"
                min={0}
                max={50}
                step={1}
                disabled={!options.enableCommittedCapacityDiscount}
                value={options.committedCapacityDiscountPercent}
                onChange={(e) =>
                  update(
                    'committedCapacityDiscountPercent',
                    Math.max(0, Math.min(50, Number(e.target.value) || 0)),
                  )
                }
                className="w-14 rounded border border-amber-300 bg-white px-1.5 py-0.5 text-right text-xs font-medium text-slate-900 disabled:opacity-50"
              />
            </div>
            <p className="text-[11px] text-amber-800">
              Not a universal provider discount.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
