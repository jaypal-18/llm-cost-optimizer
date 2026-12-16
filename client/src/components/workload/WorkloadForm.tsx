import { AlertCircle, Loader2, Plus, RotateCcw, Send } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useWorkloadSession } from '../../hooks/useWorkloadSession';
import { validateWorkloadDraft, validateWorkloads } from '../../schemas/workloadSchema';
import type {
  WorkloadEditableField,
  WorkloadEntry,
  WorkloadFieldErrors,
} from '../../types/workload';
import { WorkloadCard } from './WorkloadCard';
import { WorkloadPreview } from './WorkloadPreview';

export function WorkloadForm() {
  const {
    workloads,
    maxWorkloads,
    addWorkload,
    removeWorkload,
    updateWorkloadField,
    resetWorkloads,
  } = useWorkloadSession();

  const [errorsById, setErrorsById] = useState<Record<string, WorkloadFieldErrors>>({});
  const [hasAttemptedSubmit, setHasAttemptedSubmit] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [validatedEntries, setValidatedEntries] = useState<WorkloadEntry[] | null>(null);

  const handleFieldChange = (id: string, field: WorkloadEditableField, value: string) => {
    updateWorkloadField(id, field, value);

    // Clear the edited field's error immediately while typing to reduce visual friction.
    setErrorsById((prev) => {
      const existing = prev[id];
      if (!existing || !existing[field]) {
        return prev;
      }
      const updatedCardErrors = { ...existing };
      delete updatedCardErrors[field];
      return {
        ...prev,
        [id]: updatedCardErrors,
      };
    });
  };

  const handleFieldBlur = (id: string) => {
    if (!hasAttemptedSubmit) {
      return;
    }
    const target = workloads.find((item) => item.id === id);
    if (!target) {
      return;
    }
    const { errors } = validateWorkloadDraft(target);
    setErrorsById((prev) => ({
      ...prev,
      [id]: errors,
    }));
  };

  const handleRemoveWorkload = (id: string) => {
    removeWorkload(id);
    setErrorsById((prev) => {
      if (!(id in prev)) {
        return prev;
      }
      const next = { ...prev };
      delete next[id];
      return next;
    });
  };

  const handleReset = () => {
    resetWorkloads();
    setErrorsById({});
    setHasAttemptedSubmit(false);
    setValidatedEntries(null);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setHasAttemptedSubmit(true);
    setIsSubmitting(true);

    try {
      // Brief async yield so loading state renders predictably and prepares for Day 2 API calls.
      await new Promise((resolve) => window.setTimeout(resolve, 180));

      const result = validateWorkloads(workloads);
      setErrorsById(result.errorsById);

      if (result.hasErrors) {
        setValidatedEntries(null);
        return;
      }

      setValidatedEntries(result.validEntries);
    } finally {
      setIsSubmitting(false);
    }
  };

  const totalErrorCards = Object.values(errorsById).filter(
    (cardErrors) => Object.keys(cardErrors).length > 0,
  ).length;

  if (validatedEntries) {
    return (
      <WorkloadPreview
        entries={validatedEntries}
        onEdit={() => setValidatedEntries(null)}
      />
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6">
      {hasAttemptedSubmit && totalErrorCards > 0 ? (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900"
        >
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" aria-hidden="true" />
          <div>
            <p className="font-semibold">
              Please review {totalErrorCards}{' '}
              {totalErrorCards === 1 ? 'workload card' : 'workload cards'} before continuing.
            </p>
            <p className="mt-0.5 text-xs text-rose-700">
              Required fields and numeric constraints are highlighted below.
            </p>
          </div>
        </div>
      ) : null}

      <div className="space-y-5">
        {workloads.map((workload, index) => (
          <WorkloadCard
            key={workload.id}
            workload={workload}
            index={index}
            canRemove={workloads.length > 1}
            errors={errorsById[workload.id] ?? {}}
            onFieldChange={handleFieldChange}
            onFieldBlur={handleFieldBlur}
            onRemove={handleRemoveWorkload}
          />
        ))}
      </div>

      <div className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:p-5">
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={addWorkload}
            disabled={workloads.length >= maxWorkloads || isSubmitting}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-2xs transition-colors hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Add Another Workload</span>
          </button>

          <button
            type="button"
            onClick={handleReset}
            disabled={isSubmitting}
            className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 disabled:opacity-50"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>Reset</span>
          </button>
        </div>

        <div className="flex items-center justify-between gap-4 sm:justify-end">
          <span className="text-xs text-slate-500">
            {workloads.length} of {maxWorkloads} workloads
          </span>

          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-indigo-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-70"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>Validating...</span>
              </>
            ) : (
              <>
                <Send className="h-4 w-4" aria-hidden="true" />
                <span>Validate & Preview Workloads</span>
              </>
            )}
          </button>
        </div>
      </div>
    </form>
  );
}
