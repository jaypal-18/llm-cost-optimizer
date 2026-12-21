import { ArrowRight, CheckCircle2, Edit3, Info } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { WorkloadEntry } from '../../types/workload';
import { formatInteger } from '../../utils/workloadOptions';

interface WorkloadPreviewProps {
  entries: WorkloadEntry[];
  onEdit: () => void;
}

export function WorkloadPreview({ entries, onEdit }: WorkloadPreviewProps) {
  const totalRequests = entries.reduce((sum, item) => sum + item.monthlyRequests, 0);
  const totalInputTokens = entries.reduce(
    (sum, item) => sum + item.monthlyRequests * item.avgInputTokens,
    0,
  );
  const totalOutputTokens = entries.reduce(
    (sum, item) => sum + item.monthlyRequests * item.avgOutputTokens,
    0,
  );

  return (
    <div className="space-y-6">
      <div
        role="status"
        className="flex flex-col justify-between gap-4 rounded-xl border border-emerald-200 bg-emerald-50/70 p-5 sm:flex-row sm:items-center"
      >
        <div className="flex items-start gap-3">
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" aria-hidden="true" />
          <div>
            <h2 className="text-base font-semibold text-emerald-950">
              Workload profile validated ({entries.length}{' '}
              {entries.length === 1 ? 'workload' : 'workloads'})
            </h2>
            <p className="mt-1 text-sm text-emerald-800">
              All workload parameters passed server validation and are ready for deterministic cost
              calculation and optimization analysis.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onEdit}
            className="inline-flex shrink-0 items-center gap-2 rounded-lg border border-emerald-300 bg-white px-4 py-2 text-sm font-medium text-emerald-900 shadow-2xs transition-colors hover:bg-emerald-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
          >
            <Edit3 className="h-4 w-4" aria-hidden="true" />
            <span>Edit Workloads</span>
          </button>

          <Link
            to="/results"
            className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-indigo-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2"
          >
            <span>Calculate Costs &amp; View Dashboard</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>

      {/* Pure Usage Totals (No fake prices or savings) */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
            Total Monthly Requests
          </p>
          <p className="mt-2 text-2xl font-semibold text-slate-900">
            {formatInteger(totalRequests)}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
            Monthly Input Token Volume
          </p>
          <p className="mt-2 text-2xl font-semibold text-slate-900">
            {formatInteger(totalInputTokens)}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
            Monthly Output Token Volume
          </p>
          <p className="mt-2 text-2xl font-semibold text-slate-900">
            {formatInteger(totalOutputTokens)}
          </p>
        </div>
      </div>

      {/* Validated Workloads Breakdown */}
      <div className="space-y-4">
        <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-500">
          Validated Workload Summary
        </h3>

        <div className="grid gap-4 md:grid-cols-2">
          {entries.map((entry) => {
            const monthlyInput = entry.monthlyRequests * entry.avgInputTokens;
            const monthlyOutput = entry.monthlyRequests * entry.avgOutputTokens;

            return (
              <article
                key={entry.id}
                className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h4 className="text-base font-semibold text-slate-900">{entry.name}</h4>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {entry.provider} · <code className="font-mono text-slate-700">{entry.modelIdentifier}</code>
                    </p>
                  </div>
                  <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                    {entry.taskType}
                  </span>
                </div>

                <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 border-t border-slate-100 pt-4 text-xs">
                  <div>
                    <dt className="text-slate-500">Monthly requests</dt>
                    <dd className="mt-0.5 font-medium text-slate-900">
                      {formatInteger(entry.monthlyRequests)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Quality tier</dt>
                    <dd className="mt-0.5 font-medium text-slate-900">
                      {entry.qualityRequirement}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Avg tokens (in / out)</dt>
                    <dd className="mt-0.5 font-medium text-slate-900">
                      {formatInteger(entry.avgInputTokens)} / {formatInteger(entry.avgOutputTokens)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Monthly tokens (in / out)</dt>
                    <dd className="mt-0.5 font-medium text-slate-900">
                      {formatInteger(monthlyInput)} / {formatInteger(monthlyOutput)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Repeated prompt prefix</dt>
                    <dd className="mt-0.5 font-medium text-slate-900">
                      {entry.repeatedPromptPrefixPercent}%
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Batch-eligible share</dt>
                    <dd className="mt-0.5 font-medium text-slate-900">
                      {entry.batchEligiblePercent}%
                    </dd>
                  </div>
                  {entry.optionalMonthlyBillUsd !== undefined ? (
                    <div className="col-span-2">
                      <dt className="text-slate-500">Reported reference bill</dt>
                      <dd className="mt-0.5 font-medium text-slate-900">
                        ${entry.optionalMonthlyBillUsd.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} / month
                      </dd>
                    </div>
                  ) : null}
                </dl>
              </article>
            );
          })}
        </div>
      </div>

      <div className="flex items-start gap-2.5 rounded-lg border border-slate-200 bg-slate-100/70 p-4 text-xs text-slate-600">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
        <p>
          Click <span className="font-semibold text-slate-800">Calculate Costs &amp; View Dashboard</span>{' '}
          above to run the deterministic backend pricing engine, inspect sequential optimization
          strategies (model right-sizing, prompt caching, batch processing, routing, and optional
          Meterline assumption), and compare verified alternative models.
        </p>
      </div>
    </div>
  );
}
