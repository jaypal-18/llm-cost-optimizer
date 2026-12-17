import { ChevronDown, ChevronUp, Trash2 } from 'lucide-react';
import { useState } from 'react';
import type {
  WorkloadDraft,
  WorkloadEditableField,
  WorkloadFieldErrors,
} from '../../types/workload';
import { formatInteger } from '../../utils/workloadOptions';
import { WorkloadFieldsGrid } from './WorkloadFieldsGrid';

interface WorkloadCardProps {
  workload: WorkloadDraft;
  index: number;
  errors: WorkloadFieldErrors;
  onFieldChange: (id: string, field: WorkloadEditableField, value: string) => void;
  onFieldBlur: (id: string) => void;
  onRemove: (id: string) => void;
}

export function WorkloadCard({
  workload,
  index,
  errors,
  onFieldChange,
  onFieldBlur,
  onRemove,
}: WorkloadCardProps) {
  const [isExpanded, setIsExpanded] = useState(true);
  const prefixId = `workload-${workload.id}`;
  const cardTitle = workload.name.trim() || `Workload ${index + 1}`;
  const errorCount = Object.keys(errors).length;

  const parsedRequests = Number(workload.monthlyRequests);
  const summaryParts = [
    workload.provider || null,
    workload.modelIdentifier.trim() || null,
    Number.isSafeInteger(parsedRequests) && parsedRequests > 0
      ? `${formatInteger(parsedRequests)} req/mo`
      : null,
    workload.taskType || null,
  ].filter((part): part is string => part !== null);

  return (
    <section
      aria-labelledby={`${prefixId}-heading`}
      className={`rounded-xl border bg-white p-5 shadow-2xs transition-colors sm:p-6 ${
        errorCount > 0 ? 'border-rose-300' : 'border-slate-200'
      }`}
    >
      <div
        className={`flex flex-wrap items-center justify-between gap-3 ${
          isExpanded ? 'border-b border-slate-100 pb-4' : ''
        }`}
      >
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-slate-100 text-xs font-semibold text-slate-700">
            {index + 1}
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2
                id={`${prefixId}-heading`}
                className="truncate text-base font-semibold text-slate-900"
              >
                {cardTitle}
              </h2>
              {errorCount > 0 ? (
                <span className="rounded-full bg-rose-100 px-2 py-0.5 text-xs font-medium text-rose-700">
                  {errorCount} {errorCount === 1 ? 'issue' : 'issues'}
                </span>
              ) : null}
            </div>
            <p className="truncate text-xs text-slate-500">
              {summaryParts.length > 0
                ? summaryParts.join(' · ')
                : `Workload profile #${index + 1} · Saved automatically in this browser session`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setIsExpanded((prev) => !prev)}
            aria-expanded={isExpanded}
            aria-controls={`${prefixId}-fields`}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
          >
            {isExpanded ? (
              <>
                <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Collapse</span>
              </>
            ) : (
              <>
                <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Edit</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => onRemove(workload.id)}
            aria-label={`Delete ${cardTitle}`}
            title="Delete this workload"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Delete</span>
          </button>
        </div>
      </div>

      {isExpanded ? (
        <div id={`${prefixId}-fields`} className="mt-5">
          <WorkloadFieldsGrid
            idPrefix={prefixId}
            workload={workload}
            errors={errors}
            onFieldChange={(field, value) => onFieldChange(workload.id, field, value)}
            onFieldBlur={() => onFieldBlur(workload.id)}
          />
        </div>
      ) : null}
    </section>
  );
}
