import { AlertTriangle, CheckCircle2, Info, MinusCircle } from 'lucide-react';
import { formatUsd } from '../../services/analysisService';
import type { StrategyEligibility, WorkloadOptimizationResult } from '../../types/analysis';

interface OptimizationStrategiesPanelProps {
  optimization: WorkloadOptimizationResult;
}

function EligibilityBadge({
  eligibility,
  isAssignmentAssumption,
}: {
  eligibility: StrategyEligibility;
  isAssignmentAssumption?: boolean;
}) {
  if (isAssignmentAssumption && eligibility === 'conditional') {
    return (
      <span className="inline-flex items-center rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-medium text-amber-900">
        Assignment Assumption (Applied)
      </span>
    );
  }
  switch (eligibility) {
    case 'applied':
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700 ring-1 ring-inset ring-emerald-200">
          <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
          Applied
        </span>
      );
    case 'conditional':
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-medium text-amber-800 ring-1 ring-inset ring-amber-200">
          <AlertTriangle className="h-3 w-3" aria-hidden="true" />
          Conditional
        </span>
      );
    case 'assumption_required':
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-medium text-indigo-700 ring-1 ring-inset ring-indigo-200">
          <Info className="h-3 w-3" aria-hidden="true" />
          Assumption Required
        </span>
      );
    case 'eligible_not_applied':
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600">
          <MinusCircle className="h-3 w-3" aria-hidden="true" />
          Turned Off
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-500">
          Not Eligible
        </span>
      );
  }
}

export function OptimizationStrategiesPanel({
  optimization,
}: OptimizationStrategiesPanelProps) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-100 pb-4">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">
            Optimization Recommendations — {optimization.workloadName}
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Sequential waterfall preventing double-counting. Each step runs on remaining eligible
            spend from the prior step.
          </p>
        </div>
        {optimization.calculationStatus === 'calculated' ? (
          <div className="text-xs text-slate-600">
            Active model after Step 1:{' '}
            <span className="font-semibold text-slate-900">
              {optimization.activeModelAfterOptimization.provider} /{' '}
              {optimization.activeModelAfterOptimization.modelIdentifier}
            </span>
          </div>
        ) : null}
      </div>

      {optimization.warnings.length > 0 ? (
        <div className="mt-4 space-y-2">
          {optimization.warnings.map((warning, idx) => (
            <div
              key={idx}
              role="note"
              className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50/70 px-3.5 py-2.5 text-xs text-amber-950"
            >
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" aria-hidden="true" />
              <span>{warning}</span>
            </div>
          ))}
        </div>
      ) : null}

      {optimization.strategies.length === 0 ? (
        <p className="mt-4 text-xs text-slate-500">
          Optimization strategies could not be evaluated because official baseline pricing is
          unavailable for this workload.
        </p>
      ) : (
        <div className="mt-4 space-y-4">
          {optimization.strategies.map((strategy) => (
            <article
              key={strategy.key}
              className={`rounded-lg border p-4 ${
                strategy.isAssignmentAssumption
                  ? 'border-amber-200 bg-amber-50/20'
                  : 'border-slate-200 bg-slate-50/40'
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="flex h-6 w-6 items-center justify-center rounded-md bg-slate-900 text-[11px] font-semibold text-white">
                    {strategy.stepOrder}
                  </span>
                  <h3 className="text-sm font-semibold text-slate-900">
                    {strategy.strategyName}
                  </h3>
                  <EligibilityBadge
                    eligibility={strategy.eligibility}
                    isAssignmentAssumption={strategy.isAssignmentAssumption}
                  />
                </div>

                <div className="flex flex-wrap items-center gap-4 text-right text-xs">
                  <div>
                    <div className="text-[11px] text-slate-500">Eligible Cost</div>
                    <div className="font-medium text-slate-800">
                      {formatUsd(strategy.originalEligibleCostUsd)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-slate-500">Est. Savings</div>
                    <div
                      className={`font-semibold ${
                        strategy.estimatedSavingsUsd > 0 ? 'text-emerald-700' : 'text-slate-500'
                      }`}
                    >
                      {formatUsd(strategy.estimatedSavingsUsd)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-slate-500">After Step</div>
                    <div className="font-medium text-indigo-900">
                      {formatUsd(strategy.optimizedCostUsd)}
                    </div>
                  </div>
                </div>
              </div>

              <p className="mt-2.5 text-xs leading-relaxed text-slate-700">
                {strategy.explanation}
              </p>

              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                {strategy.assumptions.length > 0 ? (
                  <div>
                    <h4 className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      Assumptions
                    </h4>
                    <ul className="mt-1 list-disc space-y-0.5 pl-4 text-xs text-slate-600">
                      {strategy.assumptions.map((item, idx) => (
                        <li key={idx}>{item}</li>
                      ))}
                    </ul>
                  </div>
                ) : null}

                {strategy.limitations.length > 0 ? (
                  <div>
                    <h4 className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      Limitations &amp; Risks
                    </h4>
                    <ul className="mt-1 list-disc space-y-0.5 pl-4 text-xs text-slate-600">
                      {strategy.limitations.map((item, idx) => (
                        <li key={idx}>{item}</li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
