import { ExternalLink } from 'lucide-react';
import { formatRatePerMillion, formatUsd } from '../../services/analysisService';
import type { ModelSuitability, WorkloadOptimizationResult } from '../../types/analysis';

interface ModelComparisonTableProps {
  optimization: WorkloadOptimizationResult;
}

function SuitabilityBadge({ suitability }: { suitability: ModelSuitability }) {
  switch (suitability) {
    case 'current':
      return (
        <span className="inline-flex rounded-full bg-slate-900 px-2 py-0.5 text-[11px] font-medium text-white">
          Current
        </span>
      );
    case 'recommended':
      return (
        <span className="inline-flex rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">
          Recommended
        </span>
      );
    case 'suitable':
      return (
        <span className="inline-flex rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-medium text-indigo-700 ring-1 ring-inset ring-indigo-200">
          Suitable
        </span>
      );
    case 'upgrade_option':
      return (
        <span className="inline-flex rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700">
          Higher Cost
        </span>
      );
    case 'downgrade_risk':
      return (
        <span className="inline-flex rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800 ring-1 ring-inset ring-amber-200">
          Quality Risk
        </span>
      );
    default:
      return (
        <span className="inline-flex rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-500">
          Not Comparable
        </span>
      );
  }
}

export function ModelComparisonTable({ optimization }: ModelComparisonTableProps) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white shadow-2xs">
      <div className="border-b border-slate-100 px-5 py-4">
        <h2 className="text-sm font-semibold text-slate-900">
          Model Comparison — {optimization.workloadName}
        </h2>
        <p className="mt-0.5 text-xs text-slate-500">
          Uses verified official token rates and documented capability tiers (economy, balanced,
          flagship). No fabricated benchmark scores are shown.
        </p>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[920px] border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <th className="px-5 py-3">Model / Provider</th>
              <th className="px-3 py-3">Tier</th>
              <th className="px-3 py-3 text-right">Input / 1M</th>
              <th className="px-3 py-3 text-right">Output / 1M</th>
              <th className="px-3 py-3 text-right">Cached / 1M</th>
              <th className="px-3 py-3 text-right">Batch</th>
              <th className="px-3 py-3 text-right">Est. Cost / Mo</th>
              <th className="px-3 py-3 text-right">vs. Current</th>
              <th className="px-5 py-3">Suitability &amp; Trade-offs</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {optimization.modelComparisons.map((row) => (
              <tr
                key={`${row.provider}-${row.modelIdentifier}`}
                className={
                  row.suitability === 'recommended'
                    ? 'bg-emerald-50/40'
                    : row.suitability === 'current'
                      ? 'bg-slate-50/80'
                      : 'hover:bg-slate-50/60'
                }
              >
                <td className="px-5 py-3 align-top">
                  <div className="font-semibold text-slate-900">{row.displayName}</div>
                  <div className="mt-0.5 font-mono text-[11px] text-slate-500">
                    {row.provider} · {row.modelIdentifier}
                  </div>
                  <a
                    href={row.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-indigo-600 hover:underline"
                  >
                    <span>Pricing</span>
                    <ExternalLink className="h-2.5 w-2.5" aria-hidden="true" />
                  </a>
                </td>

                <td className="px-3 py-3 align-top">
                  <span className="capitalize text-slate-700">{row.capabilityTier}</span>
                </td>

                <td className="px-3 py-3 text-right align-top font-mono text-slate-700">
                  {formatRatePerMillion(row.inputPricePer1MUsd)}
                </td>

                <td className="px-3 py-3 text-right align-top font-mono text-slate-700">
                  {formatRatePerMillion(row.outputPricePer1MUsd)}
                </td>

                <td className="px-3 py-3 text-right align-top font-mono text-slate-700">
                  {formatRatePerMillion(row.cachedInputPricePer1MUsd)}
                </td>

                <td className="px-3 py-3 text-right align-top text-slate-700">
                  {row.batchDiscountPercent !== null ? `-${row.batchDiscountPercent}%` : '—'}
                </td>

                <td className="px-3 py-3 text-right align-top font-medium text-slate-900">
                  {row.estimatedMonthlyCostUsd !== null
                    ? formatUsd(row.estimatedMonthlyCostUsd)
                    : '—'}
                </td>

                <td className="px-3 py-3 text-right align-top">
                  {row.suitability === 'current' ? (
                    <span className="text-slate-400">Baseline</span>
                  ) : row.estimatedMonthlySavingsUsd === null ? (
                    <span className="text-slate-400">—</span>
                  ) : row.estimatedMonthlySavingsUsd >= 0 ? (
                    <span className="font-semibold text-emerald-700">
                      Save {formatUsd(row.estimatedMonthlySavingsUsd)}
                      {row.savingsPercent !== null ? ` (${row.savingsPercent.toFixed(1)}%)` : ''}
                    </span>
                  ) : (
                    <span className="font-medium text-rose-700">
                      +{formatUsd(Math.abs(row.estimatedMonthlySavingsUsd))}
                    </span>
                  )}
                </td>

                <td className="max-w-xs px-5 py-3 align-top">
                  <SuitabilityBadge suitability={row.suitability} />
                  <p className="mt-1 text-[11px] leading-snug text-slate-700">
                    {row.suitabilityReason}
                  </p>
                  <p className="mt-1 text-[11px] leading-snug text-slate-500">{row.tradeOffs}</p>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
