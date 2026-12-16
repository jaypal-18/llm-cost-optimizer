import { Trash2 } from 'lucide-react';
import {
  AI_PROVIDERS,
  QUALITY_REQUIREMENTS,
  TASK_TYPES,
  type WorkloadDraft,
  type WorkloadEditableField,
  type WorkloadFieldErrors,
} from '../../types/workload';
import {
  getModelPlaceholder,
  QUALITY_DESCRIPTIONS,
  TASK_TYPE_DESCRIPTIONS,
} from '../../utils/workloadOptions';
import { FormField } from '../common/FormField';

interface WorkloadCardProps {
  workload: WorkloadDraft;
  index: number;
  canRemove: boolean;
  errors: WorkloadFieldErrors;
  onFieldChange: (id: string, field: WorkloadEditableField, value: string) => void;
  onFieldBlur: (id: string) => void;
  onRemove: (id: string) => void;
}

function getInputClassName(hasError: boolean): string {
  return `w-full rounded-lg border bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 shadow-2xs transition-colors focus:outline-none focus:ring-2 ${
    hasError
      ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/20'
      : 'border-slate-300 focus:border-indigo-600 focus:ring-indigo-600/20'
  }`;
}

export function WorkloadCard({
  workload,
  index,
  canRemove,
  errors,
  onFieldChange,
  onFieldBlur,
  onRemove,
}: WorkloadCardProps) {
  const prefixId = `workload-${workload.id}`;
  const cardTitle = workload.name.trim() || `Workload ${index + 1}`;

  return (
    <section
      aria-labelledby={`${prefixId}-heading`}
      className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div className="flex items-center gap-3">
          <span className="flex h-7 w-7 items-center justify-center rounded-md bg-slate-100 text-xs font-semibold text-slate-700">
            {index + 1}
          </span>
          <div>
            <h2 id={`${prefixId}-heading`} className="text-base font-semibold text-slate-900">
              {cardTitle}
            </h2>
            <p className="text-xs text-slate-500">
              Workload profile #{index + 1} · Saved automatically in this browser session
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onRemove(workload.id)}
          disabled={!canRemove}
          aria-label={`Remove ${cardTitle}`}
          title={
            canRemove
              ? 'Remove this workload'
              : 'At least one workload is required'
          }
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:border-slate-200 disabled:hover:bg-transparent disabled:hover:text-slate-600"
        >
          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Remove</span>
        </button>
      </div>

      <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {/* 1. Workload Name */}
        <div className="sm:col-span-2 lg:col-span-1">
          <FormField
            id={`${prefixId}-name`}
            label="Workload name"
            required
            description="Short label for this AI feature or service."
            error={errors.name}
          >
            <input
              id={`${prefixId}-name`}
              name="name"
              type="text"
              value={workload.name}
              onChange={(e) => onFieldChange(workload.id, 'name', e.target.value)}
              onBlur={() => onFieldBlur(workload.id)}
              placeholder="e.g. Customer Support Chatbot"
              aria-invalid={Boolean(errors.name)}
              aria-describedby={errors.name ? `${prefixId}-name-error` : `${prefixId}-name-desc`}
              className={getInputClassName(Boolean(errors.name))}
            />
          </FormField>
        </div>

        {/* 2. AI Provider */}
        <FormField
          id={`${prefixId}-provider`}
          label="AI provider"
          required
          description="Current model vendor serving this workload."
          error={errors.provider}
        >
          <select
            id={`${prefixId}-provider`}
            name="provider"
            value={workload.provider}
            onChange={(e) => onFieldChange(workload.id, 'provider', e.target.value)}
            onBlur={() => onFieldBlur(workload.id)}
            aria-invalid={Boolean(errors.provider)}
            aria-describedby={
              errors.provider ? `${prefixId}-provider-error` : `${prefixId}-provider-desc`
            }
            className={getInputClassName(Boolean(errors.provider))}
          >
            <option value="">Select provider...</option>
            {AI_PROVIDERS.map((provider) => (
              <option key={provider} value={provider}>
                {provider}
              </option>
            ))}
          </select>
        </FormField>

        {/* 3. Model Identifier */}
        <FormField
          id={`${prefixId}-model`}
          label="Model identifier"
          required
          description="Exact API model ID currently in production."
          error={errors.modelIdentifier}
        >
          <input
            id={`${prefixId}-model`}
            name="modelIdentifier"
            type="text"
            value={workload.modelIdentifier}
            onChange={(e) => onFieldChange(workload.id, 'modelIdentifier', e.target.value)}
            onBlur={() => onFieldBlur(workload.id)}
            placeholder={getModelPlaceholder(workload.provider)}
            aria-invalid={Boolean(errors.modelIdentifier)}
            aria-describedby={
              errors.modelIdentifier ? `${prefixId}-model-error` : `${prefixId}-model-desc`
            }
            className={getInputClassName(Boolean(errors.modelIdentifier))}
          />
        </FormField>

        {/* 4. Monthly Request Volume */}
        <FormField
          id={`${prefixId}-requests`}
          label="Monthly request volume"
          required
          description="Total API requests processed per month."
          error={errors.monthlyRequests}
        >
          <input
            id={`${prefixId}-requests`}
            name="monthlyRequests"
            type="number"
            inputMode="numeric"
            min={1}
            step={1}
            value={workload.monthlyRequests}
            onChange={(e) => onFieldChange(workload.id, 'monthlyRequests', e.target.value)}
            onBlur={() => onFieldBlur(workload.id)}
            placeholder="e.g. 250000"
            aria-invalid={Boolean(errors.monthlyRequests)}
            aria-describedby={
              errors.monthlyRequests ? `${prefixId}-requests-error` : `${prefixId}-requests-desc`
            }
            className={getInputClassName(Boolean(errors.monthlyRequests))}
          />
        </FormField>

        {/* 5. Average Input Tokens */}
        <FormField
          id={`${prefixId}-input-tokens`}
          label="Average input tokens / request"
          required
          description="Includes system prompt, context, and user input."
          error={errors.avgInputTokens}
        >
          <input
            id={`${prefixId}-input-tokens`}
            name="avgInputTokens"
            type="number"
            inputMode="numeric"
            min={1}
            step={1}
            value={workload.avgInputTokens}
            onChange={(e) => onFieldChange(workload.id, 'avgInputTokens', e.target.value)}
            onBlur={() => onFieldBlur(workload.id)}
            placeholder="e.g. 1800"
            aria-invalid={Boolean(errors.avgInputTokens)}
            aria-describedby={
              errors.avgInputTokens
                ? `${prefixId}-input-tokens-error`
                : `${prefixId}-input-tokens-desc`
            }
            className={getInputClassName(Boolean(errors.avgInputTokens))}
          />
        </FormField>

        {/* 6. Average Output Tokens */}
        <FormField
          id={`${prefixId}-output-tokens`}
          label="Average output tokens / request"
          required
          description="Average completion length returned by the model."
          error={errors.avgOutputTokens}
        >
          <input
            id={`${prefixId}-output-tokens`}
            name="avgOutputTokens"
            type="number"
            inputMode="numeric"
            min={1}
            step={1}
            value={workload.avgOutputTokens}
            onChange={(e) => onFieldChange(workload.id, 'avgOutputTokens', e.target.value)}
            onBlur={() => onFieldBlur(workload.id)}
            placeholder="e.g. 350"
            aria-invalid={Boolean(errors.avgOutputTokens)}
            aria-describedby={
              errors.avgOutputTokens
                ? `${prefixId}-output-tokens-error`
                : `${prefixId}-output-tokens-desc`
            }
            className={getInputClassName(Boolean(errors.avgOutputTokens))}
          />
        </FormField>

        {/* 7. Task Type */}
        <FormField
          id={`${prefixId}-task-type`}
          label="Task type"
          required
          description={
            workload.taskType
              ? TASK_TYPE_DESCRIPTIONS[workload.taskType]
              : 'Primary functional pattern of this workload.'
          }
          error={errors.taskType}
        >
          <select
            id={`${prefixId}-task-type`}
            name="taskType"
            value={workload.taskType}
            onChange={(e) => onFieldChange(workload.id, 'taskType', e.target.value)}
            onBlur={() => onFieldBlur(workload.id)}
            aria-invalid={Boolean(errors.taskType)}
            aria-describedby={
              errors.taskType ? `${prefixId}-task-type-error` : `${prefixId}-task-type-desc`
            }
            className={getInputClassName(Boolean(errors.taskType))}
          >
            <option value="">Select task type...</option>
            {TASK_TYPES.map((task) => (
              <option key={task} value={task}>
                {task}
              </option>
            ))}
          </select>
        </FormField>

        {/* 8. Quality Requirement */}
        <FormField
          id={`${prefixId}-quality`}
          label="Quality requirement"
          required
          description={
            workload.qualityRequirement
              ? QUALITY_DESCRIPTIONS[workload.qualityRequirement]
              : 'Tolerance for smaller or faster model alternatives.'
          }
          error={errors.qualityRequirement}
        >
          <select
            id={`${prefixId}-quality`}
            name="qualityRequirement"
            value={workload.qualityRequirement}
            onChange={(e) => onFieldChange(workload.id, 'qualityRequirement', e.target.value)}
            onBlur={() => onFieldBlur(workload.id)}
            aria-invalid={Boolean(errors.qualityRequirement)}
            aria-describedby={
              errors.qualityRequirement ? `${prefixId}-quality-error` : `${prefixId}-quality-desc`
            }
            className={getInputClassName(Boolean(errors.qualityRequirement))}
          >
            <option value="">Select quality tier...</option>
            {QUALITY_REQUIREMENTS.map((tier) => (
              <option key={tier} value={tier}>
                {tier}
              </option>
            ))}
          </select>
        </FormField>

        {/* 9. Repeated Prompt-Prefix Percentage */}
        <FormField
          id={`${prefixId}-prefix-percent`}
          label="Repeated prompt-prefix (%)"
          required
          description="Share of input tokens reused across requests (system instructions, schemas, docs)."
          error={errors.repeatedPromptPrefixPercent}
        >
          <div className="relative">
            <input
              id={`${prefixId}-prefix-percent`}
              name="repeatedPromptPrefixPercent"
              type="number"
              inputMode="decimal"
              min={0}
              max={100}
              step="1"
              value={workload.repeatedPromptPrefixPercent}
              onChange={(e) =>
                onFieldChange(workload.id, 'repeatedPromptPrefixPercent', e.target.value)
              }
              onBlur={() => onFieldBlur(workload.id)}
              placeholder="0 - 100"
              aria-invalid={Boolean(errors.repeatedPromptPrefixPercent)}
              aria-describedby={
                errors.repeatedPromptPrefixPercent
                  ? `${prefixId}-prefix-percent-error`
                  : `${prefixId}-prefix-percent-desc`
              }
              className={`${getInputClassName(Boolean(errors.repeatedPromptPrefixPercent))} pr-8`}
            />
            <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs font-medium text-slate-400">
              %
            </span>
          </div>
        </FormField>

        {/* 10. Batch Eligible Percentage */}
        <FormField
          id={`${prefixId}-batch-percent`}
          label="Batch-eligible requests (%)"
          required
          description="Share of traffic that can tolerate asynchronous batch completion (up to 24h)."
          error={errors.batchEligiblePercent}
        >
          <div className="relative">
            <input
              id={`${prefixId}-batch-percent`}
              name="batchEligiblePercent"
              type="number"
              inputMode="decimal"
              min={0}
              max={100}
              step="1"
              value={workload.batchEligiblePercent}
              onChange={(e) => onFieldChange(workload.id, 'batchEligiblePercent', e.target.value)}
              onBlur={() => onFieldBlur(workload.id)}
              placeholder="0 - 100"
              aria-invalid={Boolean(errors.batchEligiblePercent)}
              aria-describedby={
                errors.batchEligiblePercent
                  ? `${prefixId}-batch-percent-error`
                  : `${prefixId}-batch-percent-desc`
              }
              className={`${getInputClassName(Boolean(errors.batchEligiblePercent))} pr-8`}
            />
            <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs font-medium text-slate-400">
              %
            </span>
          </div>
        </FormField>

        {/* Optional Reference Field */}
        <div className="sm:col-span-2">
          <FormField
            id={`${prefixId}-monthly-bill`}
            label="Reported monthly API bill (USD)"
            required={false}
            description="For future reference only. Actual baseline spend will be calculated from token volume and official model pricing."
            error={errors.optionalMonthlyBillUsd}
          >
            <div className="relative max-w-xs">
              <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-xs font-medium text-slate-400">
                $
              </span>
              <input
                id={`${prefixId}-monthly-bill`}
                name="optionalMonthlyBillUsd"
                type="number"
                inputMode="decimal"
                min={0}
                step="0.01"
                value={workload.optionalMonthlyBillUsd}
                onChange={(e) =>
                  onFieldChange(workload.id, 'optionalMonthlyBillUsd', e.target.value)
                }
                onBlur={() => onFieldBlur(workload.id)}
                placeholder="Optional reference amount"
                aria-invalid={Boolean(errors.optionalMonthlyBillUsd)}
                aria-describedby={
                  errors.optionalMonthlyBillUsd
                    ? `${prefixId}-monthly-bill-error`
                    : `${prefixId}-monthly-bill-desc`
                }
                className={`${getInputClassName(Boolean(errors.optionalMonthlyBillUsd))} pl-7`}
              />
            </div>
          </FormField>
        </div>
      </div>
    </section>
  );
}
