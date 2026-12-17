import { AlertTriangle, Check, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { validateWorkloadDraft } from '../../schemas/workloadSchema';
import type {
  AIWorkloadParseResult,
  WorkloadDraft,
  WorkloadEditableField,
  WorkloadFieldErrors,
} from '../../types/workload';
import {
  extractedWorkloadToDraft,
  WORKLOAD_FIELD_LABELS,
} from '../../utils/workloadOptions';
import { ValidationMessage } from '../common/ValidationMessage';
import { WorkloadFieldsGrid } from './WorkloadFieldsGrid';

interface AIWorkloadPreviewProps {
  parseResult: AIWorkloadParseResult;
  canAddMore: boolean;
  onConfirmAdd: (confirmedDraft: WorkloadDraft) => void;
  onDiscard: () => void;
}

export function AIWorkloadPreview({
  parseResult,
  canAddMore,
  onConfirmAdd,
  onDiscard,
}: AIWorkloadPreviewProps) {
  const [draft, setDraft] = useState<WorkloadDraft>(() =>
    extractedWorkloadToDraft(parseResult.extractedWorkload),
  );
  const [errors, setErrors] = useState<WorkloadFieldErrors>({});
  const [hasAttemptedConfirm, setHasAttemptedConfirm] = useState(false);

  const missingSet = useMemo(
    () => new Set<WorkloadEditableField>(parseResult.missingFields),
    [parseResult.missingFields],
  );

  const flaggedReasons = useMemo(() => {
    const map: Partial<Record<WorkloadEditableField, string>> = {};
    for (const item of parseResult.flaggedFields) {
      map[item.field] = item.reason;
    }
    return map;
  }, [parseResult.flaggedFields]);

  const handleFieldChange = (field: WorkloadEditableField, value: string) => {
    setDraft((prev) => ({
      ...prev,
      [field]: value,
    }));

    setErrors((prev) => {
      if (!prev[field]) {
        return prev;
      }
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const handleBlur = () => {
    if (!hasAttemptedConfirm) {
      return;
    }
    const { errors: nextErrors } = validateWorkloadDraft(draft);
    setErrors(nextErrors);
  };

  const handleConfirm = () => {
    setHasAttemptedConfirm(true);
    const { data, errors: validationErrors } = validateWorkloadDraft(draft);

    if (!data) {
      setErrors(validationErrors);
      return;
    }

    onConfirmAdd(draft);
  };

  const remainingMissingLabels = parseResult.missingFields
    .filter((field) => draft[field].trim() === '')
    .map((field) => WORKLOAD_FIELD_LABELS[field]);

  return (
    <section
      aria-labelledby="ai-preview-heading"
      className="rounded-xl border-2 border-indigo-300 bg-white p-5 shadow-sm sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
        <div>
          <span className="inline-flex items-center rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-700">
            Pending Your Confirmation
          </span>
          <h2 id="ai-preview-heading" className="mt-2 text-base font-semibold text-slate-900">
            Review &amp; Edit AI-Extracted Workload
          </h2>
          <p className="mt-0.5 text-xs text-slate-600">
            Nothing is added to your workload list until you review these values and click{' '}
            <span className="font-medium text-slate-800">Confirm &amp; Add Workload</span>.
          </p>
        </div>

        <button
          type="button"
          onClick={onDiscard}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Discard</span>
        </button>
      </div>

      <div className="mt-4 space-y-3">
        {remainingMissingLabels.length > 0 ? (
          <ValidationMessage
            variant="warning"
            title="Some required details were missing or unclear"
            description={`Left blank intentionally (not guessed): ${remainingMissingLabels.join(', ')}. Complete these highlighted fields before confirming.`}
          />
        ) : null}

        {parseResult.flaggedFields.length > 0 ? (
          <div className="rounded-lg border border-amber-200 bg-amber-50/70 px-4 py-3 text-xs text-amber-950">
            <div className="flex items-center gap-2 font-semibold">
              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
              <span>Fields flagged for confirmation</span>
            </div>
            <ul className="mt-1.5 list-disc space-y-0.5 pl-5 text-amber-900">
              {parseResult.flaggedFields.map((flag) => (
                <li key={flag.field}>
                  <span className="font-medium">{WORKLOAD_FIELD_LABELS[flag.field]}:</span>{' '}
                  {flag.reason}
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        {parseResult.summaryNotes.length > 0 ? (
          <ul className="space-y-1 rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs text-slate-600">
            {parseResult.summaryNotes.map((note, idx) => (
              <li key={idx}>• {note}</li>
            ))}
          </ul>
        ) : null}

        {!canAddMore ? (
          <ValidationMessage
            variant="error"
            title="Maximum workload limit reached"
            description="Delete an existing workload card below before adding another."
          />
        ) : null}
      </div>

      <div className="mt-5">
        <WorkloadFieldsGrid
          idPrefix="ai-preview"
          workload={draft}
          errors={errors}
          missingFields={missingSet}
          flaggedReasons={flaggedReasons}
          onFieldChange={handleFieldChange}
          onFieldBlur={handleBlur}
        />
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-end gap-3 border-t border-slate-100 pt-4">
        <button
          type="button"
          onClick={onDiscard}
          className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={handleConfirm}
          disabled={!canAddMore}
          className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-indigo-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Check className="h-4 w-4" aria-hidden="true" />
          <span>Confirm &amp; Add Workload</span>
        </button>
      </div>
    </section>
  );
}
