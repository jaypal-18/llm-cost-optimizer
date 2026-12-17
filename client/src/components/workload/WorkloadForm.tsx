import { Loader2, RotateCcw, Send } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { useWorkloadSession } from '../../hooks/useWorkloadSession';
import {
  validateWorkloadDraft,
  validateWorkloads,
  workloadCollectionSchema,
} from '../../schemas/workloadSchema';
import {
  getAiStatus,
  validateWorkloadsOnServer,
  WorkloadApiError,
} from '../../services/workloadService';
import type {
  AIStatusResponse,
  AIWorkloadParseResult,
  WorkloadDraft,
  WorkloadEditableField,
  WorkloadEntry,
  WorkloadFieldErrors,
} from '../../types/workload';
import { LoadingState } from '../common/LoadingState';
import { ValidationMessage } from '../common/ValidationMessage';
import { AddWorkloadButton } from './AddWorkloadButton';
import { AIWorkloadInput } from './AIWorkloadInput';
import { AIWorkloadPreview } from './AIWorkloadPreview';
import { WorkloadList } from './WorkloadList';
import { WorkloadPreview } from './WorkloadPreview';

export function WorkloadForm() {
  const {
    workloads,
    maxWorkloads,
    addWorkload,
    addPreparedWorkload,
    removeWorkload,
    updateWorkloadField,
    resetWorkloads,
  } = useWorkloadSession();

  const [errorsById, setErrorsById] = useState<Record<string, WorkloadFieldErrors>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [hasAttemptedSubmit, setHasAttemptedSubmit] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [validatedEntries, setValidatedEntries] = useState<WorkloadEntry[] | null>(null);

  const [aiStatus, setAiStatus] = useState<AIStatusResponse | null>(null);
  const [aiStatusChecked, setAiStatusChecked] = useState(false);
  const [pendingAiResult, setPendingAiResult] = useState<{
    key: number;
    result: AIWorkloadParseResult;
  } | null>(null);
  const [intakeNotice, setIntakeNotice] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    getAiStatus(controller.signal)
      .then((status) => {
        setAiStatus(status);
        setAiStatusChecked(true);
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setAiStatus(null);
          setAiStatusChecked(true);
        }
      });

    return () => controller.abort();
  }, []);

  const handleFieldChange = (id: string, field: WorkloadEditableField, value: string) => {
    updateWorkloadField(id, field, value);
    setFormError(null);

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

  const handleAddEmpty = () => {
    addWorkload();
    setFormError(null);
    setIntakeNotice(null);
  };

  const handleRemoveWorkload = (id: string) => {
    removeWorkload(id);
    setFormError(null);
    setIntakeNotice(null);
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
    setFormError(null);
    setHasAttemptedSubmit(false);
    setValidatedEntries(null);
    setPendingAiResult(null);
    setIntakeNotice(null);
  };

  const handleAiParsed = (result: AIWorkloadParseResult) => {
    setPendingAiResult({
      key: Date.now(),
      result,
    });
    setIntakeNotice(null);
  };

  const handleConfirmAiWorkload = (confirmedDraft: WorkloadDraft) => {
    if (workloads.length >= maxWorkloads) {
      return;
    }
    addPreparedWorkload(confirmedDraft);
    setPendingAiResult(null);
    setFormError(null);
    setIntakeNotice(
      `Added "${confirmedDraft.name.trim()}" to your workloads. Saved to this browser session.`,
    );
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setHasAttemptedSubmit(true);
    setFormError(null);
    setIntakeNotice(null);

    if (workloads.length === 0) {
      setFormError('Add at least one AI workload before validating and previewing.');
      return;
    }

    const collectionCheck = workloadCollectionSchema.safeParse(workloads);
    const localResult = validateWorkloads(workloads);
    setErrorsById(localResult.errorsById);

    if (!collectionCheck.success || localResult.hasErrors) {
      if (!localResult.hasErrors && !collectionCheck.success) {
        setFormError(
          collectionCheck.error.issues[0]?.message ?? 'Please check your workload entries.',
        );
      }
      setValidatedEntries(null);
      return;
    }

    setIsSubmitting(true);

    try {
      const serverValidation = await validateWorkloadsOnServer(workloads);
      setValidatedEntries(serverValidation.workloads);
    } catch (error) {
      setValidatedEntries(null);
      if (error instanceof WorkloadApiError) {
        if (error.errorsById && Object.keys(error.errorsById).length > 0) {
          setErrorsById(error.errorsById);
        }
        setFormError(error.formError || error.message);
      } else {
        setFormError('Failed to validate workloads with the server. Please try again.');
      }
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
    <div className="space-y-6">
      <AIWorkloadInput
        aiStatus={aiStatus}
        aiStatusChecked={aiStatusChecked}
        disabled={isSubmitting}
        onParsed={handleAiParsed}
      />

      {pendingAiResult ? (
        <AIWorkloadPreview
          key={pendingAiResult.key}
          parseResult={pendingAiResult.result}
          canAddMore={workloads.length < maxWorkloads}
          onConfirmAdd={handleConfirmAiWorkload}
          onDiscard={() => setPendingAiResult(null)}
        />
      ) : null}

      {intakeNotice ? (
        <ValidationMessage
          variant="success"
          title={intakeNotice}
          description="You can continue editing its fields below or add more workloads."
        />
      ) : null}

      <form onSubmit={handleSubmit} noValidate className="space-y-6">
        {formError ? (
          <ValidationMessage
            variant="error"
            title={formError}
            description={
              totalErrorCards > 0
                ? 'Required fields and numeric constraints are highlighted on the cards below.'
                : undefined
            }
          />
        ) : hasAttemptedSubmit && totalErrorCards > 0 ? (
          <ValidationMessage
            variant="error"
            title={`Please review ${totalErrorCards} ${totalErrorCards === 1 ? 'workload card' : 'workload cards'} before continuing.`}
            description="Required fields and numeric constraints are highlighted below."
          />
        ) : null}

        <WorkloadList
          workloads={workloads}
          errorsById={errorsById}
          maxWorkloads={maxWorkloads}
          onFieldChange={handleFieldChange}
          onFieldBlur={handleFieldBlur}
          onRemove={handleRemoveWorkload}
          onAddEmpty={handleAddEmpty}
        />

        {isSubmitting ? (
          <LoadingState
            message="Validating workloads with backend API..."
            detail="Verifying schema constraints before preview."
          />
        ) : null}

        <div className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:p-5">
          <div className="flex flex-wrap items-center gap-3">
            <AddWorkloadButton
              onClick={handleAddEmpty}
              disabled={workloads.length >= maxWorkloads || isSubmitting}
            />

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
              disabled={isSubmitting || workloads.length === 0}
              title={
                workloads.length === 0
                  ? 'Add at least one workload to validate and preview'
                  : 'Validate all workloads on frontend and backend'
              }
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-indigo-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>Validating...</span>
                </>
              ) : (
                <>
                  <Send className="h-4 w-4" aria-hidden="true" />
                  <span>Validate &amp; Preview Workloads</span>
                </>
              )}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
