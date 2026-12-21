import { AlertCircle, Calculator, DollarSign, Layers, TrendingDown } from 'lucide-react';
import { formatUsd } from '../../services/analysisService';
import type { AnalysisSummary } from '../../types/analysis';

interface DashboardSummaryCardsProps {
  summary: AnalysisSummary;
  meterlineEnabled: boolean;
}

export function DashboardSummaryCards({
  summary,
  meterlineEnabled,
}: DashboardSummaryCardsProps) {
  const hasSavings = summary.estimatedMonthlySavingsUsd > 0;

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
              Current Est. / Mo
            </p>
            <DollarSign className="h-4 w-4 text-slate-400" aria-hidden="true" />
          </div>
          <p className="mt-2 text-2xl font-semibold tracking-tight text-slate-900">
            {formatUsd(summary.currentMonthlyCostUsd)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Baseline from official rates
          </p>
        </article>

        <article className="rounded-xl border border-indigo-200 bg-indigo-50/40 p-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium uppercase tracking-wider text-indigo-700">
              Optimized Est. / Mo
            </p>
            <Calculator className="h-4 w-4 text-indigo-500" aria-hidden="true" />
          </div>
          <p className="mt-2 text-2xl font-semibold tracking-tight text-indigo-950">
            {formatUsd(summary.potentialOptimizedMonthlyCostUsd)}
          </p>
          <p className="mt-1 text-xs text-indigo-700">
            {meterlineEnabled ? 'Includes Meterline assumption' : 'Provider pricing levers only'}
          </p>
        </article>

        <article className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium uppercase tracking-wider text-emerald-700">
              Est. Monthly Savings
            </p>
            <TrendingDown className="h-4 w-4 text-emerald-600" aria-hidden="true" />
          </div>
          <p className="mt-2 text-2xl font-semibold tracking-tight text-emerald-950">
            {formatUsd(summary.estimatedMonthlySavingsUsd)}
          </p>
          <p className="mt-1 text-xs font-medium text-emerald-700">
            {hasSavings ? `~${summary.savingsPercent.toFixed(1)}% potential reduction` : 'No savings modeled yet'}
          </p>
        </article>

        <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
              Est. Annual Savings
            </p>
            <TrendingDown className="h-4 w-4 text-slate-400" aria-hidden="true" />
          </div>
          <p className="mt-2 text-2xl font-semibold tracking-tight text-slate-900">
            {formatUsd(summary.estimatedAnnualSavingsUsd)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            12× monthly estimate
          </p>
        </article>

        <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs sm:col-span-2 lg:col-span-1">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
              Workloads Analyzed
            </p>
            <Layers className="h-4 w-4 text-slate-400" aria-hidden="true" />
          </div>
          <p className="mt-2 text-2xl font-semibold tracking-tight text-slate-900">
            {summary.calculatedWorkloads}
            <span className="ml-1 text-sm font-normal text-slate-400">
              / {summary.totalWorkloads}
            </span>
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {summary.unavailablePricingWorkloads > 0
              ? `${summary.unavailablePricingWorkloads} unpriced skipped`
              : summary.deprecatedModelWorkloads > 0
                ? `${summary.deprecatedModelWorkloads} deprecated flagged`
                : 'All priced & verified'}
          </p>
        </article>
      </div>

      {summary.reportedReferenceBillTotalUsd !== null ? (
        <div className="flex items-start gap-2.5 rounded-lg border border-slate-200 bg-white px-4 py-3 text-xs text-slate-600">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
          <p>
            <span className="font-medium text-slate-800">Reference bill comparison:</span> You
            reported{' '}
            <span className="font-semibold text-slate-900">
              {formatUsd(summary.reportedReferenceBillTotalUsd)}/mo
            </span>{' '}
            across {summary.reportedReferenceBillWorkloadCount}{' '}
            {summary.reportedReferenceBillWorkloadCount === 1 ? 'workload' : 'workloads'}. Baseline
            estimates above are calculated strictly from token counts and published official API
            rates ({formatUsd(summary.currentMonthlyCostUsd)}/mo total). Differences may reflect
            existing caching, retries, reasoning tokens, or enterprise discounts.
          </p>
        </div>
      ) : null}
    </div>
  );
}
