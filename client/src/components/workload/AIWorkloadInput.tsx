import { Sparkles } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import {
  AI_DESCRIPTION_MAX_CHARS,
  aiDescriptionSchema,
} from '../../schemas/workloadSchema';
import {
  parseWorkloadWithAi,
  WorkloadApiError,
} from '../../services/workloadService';
import type { AIStatusResponse, AIWorkloadParseResult } from '../../types/workload';
import { LoadingState } from '../common/LoadingState';
import { ValidationMessage } from '../common/ValidationMessage';

const EXAMPLE_DESCRIPTION =
  'Our company runs a customer support chatbot using OpenAI. It handles around 100,000 requests monthly. Each request uses approximately 2,000 input tokens and 500 output tokens. Around 40% of requests contain a repeated prompt prefix. We can process 20% of requests in batches.';

interface AIWorkloadInputProps {
  aiStatus: AIStatusResponse | null;
  aiStatusChecked: boolean;
  disabled?: boolean;
  onParsed: (result: AIWorkloadParseResult) => void;
}

export function AIWorkloadInput({
  aiStatus,
  aiStatusChecked,
  disabled = false,
  onParsed,
}: AIWorkloadInputProps) {
  const [description, setDescription] = useState('');
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);
  const [isParsing, setIsParsing] = useState(false);

  const isUnavailable = aiStatusChecked && aiStatus !== null && !aiStatus.configured;
  const isDescriptionEmpty = description.trim().length === 0;

  const handleParse = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setApiError(null);

    const validation = aiDescriptionSchema.safeParse(description);
    if (!validation.success) {
      setFieldError(validation.error.issues[0]?.message ?? 'Invalid workload description.');
      return;
    }

    setFieldError(null);
    setIsParsing(true);

    try {
      const result = await parseWorkloadWithAi(validation.data);
      onParsed(result);
    } catch (error) {
      if (error instanceof WorkloadApiError) {
        if (error.fieldErrors?.description) {
          setFieldError(error.fieldErrors.description);
        } else {
          setApiError(error.message);
        }
      } else {
        setApiError(
          'Unable to parse workload description right now. Please add your workload manually below.',
        );
      }
    } finally {
      setIsParsing(false);
    }
  };

  return (
    <section
      aria-labelledby="ai-intake-heading"
      className="rounded-xl border border-indigo-200/80 bg-white p-5 shadow-2xs sm:p-6"
    >
      <div className="flex flex-col justify-between gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center">
        <div className="flex items-start gap-3">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
            <Sparkles className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <h2 id="ai-intake-heading" className="text-base font-semibold text-slate-900">
              AI-Assisted Workload Intake
            </h2>
            <p className="text-xs leading-relaxed text-slate-600">
              Describe an AI service in plain English. We will extract structured fields for you to
              review and confirm before adding.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            setDescription(EXAMPLE_DESCRIPTION);
            setFieldError(null);
            setApiError(null);
          }}
          disabled={isParsing || disabled}
          className="self-start rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 disabled:opacity-50 sm:self-center"
        >
          Use example description
        </button>
      </div>

      {isUnavailable ? (
        <div className="mt-4">
          <ValidationMessage
            variant="info"
            title="Gemini AI parsing is not fully configured on the server"
            description={
              aiStatus?.reason
                ? `${aiStatus.reason} You can still use the manual workload cards below.`
                : 'Add a valid GEMINI_API_KEY and GEMINI_MODEL in server/.env to enable automatic text extraction. You can still use the manual workload cards below.'
            }
          />
        </div>
      ) : null}

      <form onSubmit={handleParse} noValidate className="mt-4 space-y-3">
        <div>
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="ai-workload-description"
              className="block text-sm font-medium text-slate-800"
            >
              Workload description
            </label>
            <span className="text-xs text-slate-400">
              {description.length.toLocaleString('en-US')} /{' '}
              {AI_DESCRIPTION_MAX_CHARS.toLocaleString('en-US')}
            </span>
          </div>

          <textarea
            id="ai-workload-description"
            name="description"
            rows={3}
            value={description}
            onChange={(e) => {
              setDescription(e.target.value);
              if (fieldError) {
                setFieldError(null);
              }
              if (apiError) {
                setApiError(null);
              }
            }}
            disabled={isParsing || disabled}
            maxLength={AI_DESCRIPTION_MAX_CHARS}
            placeholder="e.g. Our company runs a customer support chatbot using OpenAI with 100,000 monthly requests, ~2,000 input tokens and ~500 output tokens..."
            aria-invalid={Boolean(fieldError)}
            aria-describedby={
              fieldError ? 'ai-workload-description-error' : 'ai-workload-description-help'
            }
            className={`mt-1.5 w-full rounded-lg border bg-white px-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 shadow-2xs transition-colors focus:outline-none focus:ring-2 disabled:bg-slate-50 ${
              fieldError
                ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/20'
                : 'border-slate-300 focus:border-indigo-600 focus:ring-indigo-600/20'
            }`}
          />

          {fieldError ? (
            <p
              id="ai-workload-description-error"
              role="alert"
              className="mt-1.5 text-xs font-medium text-rose-600"
            >
              {fieldError}
            </p>
          ) : (
            <p id="ai-workload-description-help" className="mt-1.5 text-xs text-slate-500">
              Include provider, model, monthly volume, token sizes, and caching or batching shares
              if known. Missing items will be left blank for your review.
            </p>
          )}
        </div>

        {isParsing ? (
          <LoadingState
            message="Extracting workload structure..."
            detail="Validating AI output against schema rules."
          />
        ) : null}

        {apiError ? (
          <ValidationMessage
            variant="warning"
            title="Could not extract workload automatically"
            description={apiError}
          />
        ) : null}

        <div className="flex flex-wrap items-center justify-end gap-3">
          {description.length > 0 ? (
            <button
              type="button"
              onClick={() => {
                setDescription('');
                setFieldError(null);
                setApiError(null);
              }}
              disabled={isParsing}
              className="rounded-lg px-3 py-2 text-xs font-medium text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
            >
              Clear
            </button>
          ) : null}

          <button
            type="submit"
            disabled={isParsing || disabled || isDescriptionEmpty}
            className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white shadow-xs transition-colors hover:bg-slate-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            <span>{isParsing ? 'Parsing...' : 'Parse Workload with AI'}</span>
          </button>
        </div>
      </form>
    </section>
  );
}
