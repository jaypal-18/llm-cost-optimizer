import { AlertTriangle, ExternalLink } from 'lucide-react';
import { formatUsd } from '../../services/analysisService';
import type { WorkloadCostResult, WorkloadOptimizationResult } from '../../types/analysis';
import { formatInteger } from '../../utils/workloadOptions';

interface WorkloadResultsTableProps {
  workloads: WorkloadCostResult[];
  optimizations: WorkloadOptimizationResult[];
  selectedWorkloadId: string;
  onSelectWorkload: (workloadId: string) => void;
}

export function WorkloadResultsTable({
  workloads,
  optimizations,
  selectedWorkloadId,
  onSelectWorkload,
}: WorkloadResultsTableProps) {
  const optMap = new Map(optimizations.map((o) => [o.workloadId, o]));

  return (
    <section className="rounded-xl border border-slate-200 bg-white shadow-2xs">
      <div className="border-b border-slate-100 px-5 py-4">
        <h2 className="text-sm font-semibold text-slate-900">
          Individual Workload Cost Estimates
        </h2>
        <p className="mt-0.5 text-xs text-slate-500">
          Select a workload row to inspect its optimization steps and alternative model comparison
          below.
        </p>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[780px] border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <th className="px-5 py-3">Workload</th>
              <th className="px-4 py-3">Current Model</th>
              <th className="px-4 py-3">Pricing Status</th>
              <th className="px-4 py-3 text-right">Monthly Tokens (In / Out)</th>
              <th className="px-4 py-3 text-right">Current Est. / Mo</th>
              <th className="px-4 py-3 text-right">Optimized Est. / Mo</th>
              <th className="px-5 py-3 text-right">Est. Savings / Mo</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {workloads.map((wl) => {
              const opt = optMap.get(wl.workloadId);
              const isSelected = wl.workloadId === selectedWorkloadId;

              return (
                <tr
                  key={wl.workloadId}
                  onClick={() => onSelectWorkload(wl.workloadId)}
                  className={`cursor-pointer transition-colors ${
                    isSelected ? 'bg-indigo-50/60' : 'hover:bg-slate-50'
                  }`}
                >
                  <td className="px-5 py-3.5 align-top">
                    <div className="font-semibold text-slate-900">{wl.name}</div>
                    <div className="mt-0.5 text-[11px] text-slate-500">
                      {wl.taskType} · {wl.qualityRequirement}
                    </div>
                  </td>

                  <td className="px-4 py-3.5 align-top">
                    <div className="font-medium text-slate-800">
                      {wl.displayName ?? wl.modelIdentifier}
                    </div>
                    <div className="mt-0.5 font-mono text-[11px] text-slate-500">
                      {wl.provider} / {wl.modelIdentifier}
                    </div>
                  </td>

                  <td className="px-4 py-3.5 align-top">
                    {wl.pricingStatus === 'verified' ? (
                      <span className="inline-flex items-center rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700 ring-1 ring-inset ring-emerald-200">
                        Verified
                      </span>
                    ) : wl.pricingStatus === 'deprecated' ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800 ring-1 ring-inset ring-amber-200">
                        <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                        Deprecated
                      </span>
                    ) : (
                      <span className="inline-flex items-center rounded-full bg-rose-50 px-2 py-0.5 text-[11px] font-medium text-rose-700 ring-1 ring-inset ring-rose-200">
                        Unavailable
                      </span>
                    )}
                    {wl.pricingSourceUrl ? (
                      <a
                        href={wl.pricingSourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="mt-1 flex items-center gap-1 text-[11px] text-indigo-600 hover:underline"
                      >
                        <span>Source</span>
                        <ExternalLink className="h-2.5 w-2.5" aria-hidden="true" />
                      </a>
                    ) : null}
                  </td>

                  <td className="px-4 py-3.5 text-right align-top text-slate-700">
                    <div>{formatInteger(wl.monthlyInputTokens)}</div>
                    <div className="text-[11px] text-slate-400">
                      {formatInteger(wl.monthlyOutputTokens)}
                    </div>
                  </td>

                  <td className="px-4 py-3.5 text-right align-top font-medium text-slate-900">
                    {wl.calculationStatus === 'calculated' ? (
                      formatUsd(wl.monthlyTotalCostUsd)
                    ) : (
                      <span className="text-slate-400">—</span>
                    )}
                  </td>

                  <td className="px-4 py-3.5 text-right align-top font-medium text-indigo-900">
                    {opt && wl.calculationStatus === 'calculated' ? (
                      formatUsd(opt.optimizedMonthlyCostUsd)
                    ) : (
                      <span className="text-slate-400">—</span>
                    )}
                  </td>

                  <td className="px-5 py-3.5 text-right align-top">
                    {opt && wl.calculationStatus === 'calculated' ? (
                      <>
                        <div className="font-semibold text-emerald-700">
                          {formatUsd(opt.estimatedMonthlySavingsUsd)}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {opt.savingsPercent.toFixed(1)}%
                        </div>
                      </>
                    ) : (
                      <span className="text-slate-400">Unpriced</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
