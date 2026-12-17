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

interface WorkloadFieldsGridProps {
  idPrefix: string;
  workload: WorkloadDraft;
  errors: WorkloadFieldErrors;
  missingFields?: ReadonlySet<WorkloadEditableField>;
  flaggedReasons?: Partial<Record<WorkloadEditableField, string>>;
  onFieldChange: (field: WorkloadEditableField, value: string) => void;
  onFieldBlur?: () => void;
}

function getInputClassName(hasError: boolean, needsReview: boolean): string {
  const base =
    'w-full rounded-lg border bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 shadow-2xs transition-colors focus:outline-none focus:ring-2';

  if (hasError) {
    return `${base} border-rose-400 focus:border-rose-500 focus:ring-rose-500/20`;
  }
  if (needsReview) {
    return `${base} border-amber-400 bg-amber-50/30 focus:border-indigo-600 focus:ring-indigo-600/20`;
  }
  return `${base} border-slate-300 focus:border-indigo-600 focus:ring-indigo-600/20`;
}

export function WorkloadFieldsGrid({
  idPrefix,
  workload,
  errors,
  missingFields,
  flaggedReasons,
  onFieldChange,
  onFieldBlur,
}: WorkloadFieldsGridProps) {
  const getDescription = (
    field: WorkloadEditableField,
    defaultDesc: string,
  ): string => {
    if (missingFields?.has(field)) {
      return `Not specified in description — please enter. ${defaultDesc}`;
    }
    const flagReason = flaggedReasons?.[field];
    if (flagReason) {
      return `Please confirm: ${flagReason}`;
    }
    return defaultDesc;
  };

  const needsReview = (field: WorkloadEditableField): boolean =>
    Boolean(missingFields?.has(field) || flaggedReasons?.[field]);

  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {/* 1. Workload Name */}
      <div className="sm:col-span-2 lg:col-span-1">
        <FormField
          id={`${idPrefix}-name`}
          label="Workload name"
          required
          description={getDescription('name', 'Short label for this AI feature or service.')}
          error={errors.name}
        >
          <input
            id={`${idPrefix}-name`}
            name="name"
            type="text"
            value={workload.name}
            onChange={(e) => onFieldChange('name', e.target.value)}
            onBlur={onFieldBlur}
            placeholder="e.g. Customer Support Chatbot"
            aria-invalid={Boolean(errors.name)}
            aria-describedby={errors.name ? `${idPrefix}-name-error` : `${idPrefix}-name-desc`}
            className={getInputClassName(Boolean(errors.name), needsReview('name'))}
          />
        </FormField>
      </div>

      {/* 2. AI Provider */}
      <FormField
        id={`${idPrefix}-provider`}
        label="AI provider"
        required
        description={getDescription('provider', 'Current model vendor serving this workload.')}
        error={errors.provider}
      >
        <select
          id={`${idPrefix}-provider`}
          name="provider"
          value={workload.provider}
          onChange={(e) => onFieldChange('provider', e.target.value)}
          onBlur={onFieldBlur}
          aria-invalid={Boolean(errors.provider)}
          aria-describedby={
            errors.provider ? `${idPrefix}-provider-error` : `${idPrefix}-provider-desc`
          }
          className={getInputClassName(Boolean(errors.provider), needsReview('provider'))}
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
        id={`${idPrefix}-model`}
        label="Model identifier"
        required
        description={getDescription('modelIdentifier', 'Exact API model ID currently in production.')}
        error={errors.modelIdentifier}
      >
        <input
          id={`${idPrefix}-model`}
          name="modelIdentifier"
          type="text"
          value={workload.modelIdentifier}
          onChange={(e) => onFieldChange('modelIdentifier', e.target.value)}
          onBlur={onFieldBlur}
          placeholder={getModelPlaceholder(workload.provider)}
          aria-invalid={Boolean(errors.modelIdentifier)}
          aria-describedby={
            errors.modelIdentifier ? `${idPrefix}-model-error` : `${idPrefix}-model-desc`
          }
          className={getInputClassName(
            Boolean(errors.modelIdentifier),
            needsReview('modelIdentifier'),
          )}
        />
      </FormField>

      {/* 4. Monthly Request Volume */}
      <FormField
        id={`${idPrefix}-requests`}
        label="Monthly request volume"
        required
        description={getDescription('monthlyRequests', 'Total API requests processed per month.')}
        error={errors.monthlyRequests}
      >
        <input
          id={`${idPrefix}-requests`}
          name="monthlyRequests"
          type="number"
          inputMode="numeric"
          min={1}
          step={1}
          value={workload.monthlyRequests}
          onChange={(e) => onFieldChange('monthlyRequests', e.target.value)}
          onBlur={onFieldBlur}
          placeholder="e.g. 250000"
          aria-invalid={Boolean(errors.monthlyRequests)}
          aria-describedby={
            errors.monthlyRequests ? `${idPrefix}-requests-error` : `${idPrefix}-requests-desc`
          }
          className={getInputClassName(
            Boolean(errors.monthlyRequests),
            needsReview('monthlyRequests'),
          )}
        />
      </FormField>

      {/* 5. Average Input Tokens */}
      <FormField
        id={`${idPrefix}-input-tokens`}
        label="Average input tokens / request"
        required
        description={getDescription(
          'avgInputTokens',
          'Includes system prompt, context, and user input.',
        )}
        error={errors.avgInputTokens}
      >
        <input
          id={`${idPrefix}-input-tokens`}
          name="avgInputTokens"
          type="number"
          inputMode="numeric"
          min={0}
          step={1}
          value={workload.avgInputTokens}
          onChange={(e) => onFieldChange('avgInputTokens', e.target.value)}
          onBlur={onFieldBlur}
          placeholder="e.g. 1800"
          aria-invalid={Boolean(errors.avgInputTokens)}
          aria-describedby={
            errors.avgInputTokens
              ? `${idPrefix}-input-tokens-error`
              : `${idPrefix}-input-tokens-desc`
          }
          className={getInputClassName(
            Boolean(errors.avgInputTokens),
            needsReview('avgInputTokens'),
          )}
        />
      </FormField>

      {/* 6. Average Output Tokens */}
      <FormField
        id={`${idPrefix}-output-tokens`}
        label="Average output tokens / request"
        required
        description={getDescription(
          'avgOutputTokens',
          'Average completion length returned by the model.',
        )}
        error={errors.avgOutputTokens}
      >
        <input
          id={`${idPrefix}-output-tokens`}
          name="avgOutputTokens"
          type="number"
          inputMode="numeric"
          min={0}
          step={1}
          value={workload.avgOutputTokens}
          onChange={(e) => onFieldChange('avgOutputTokens', e.target.value)}
          onBlur={onFieldBlur}
          placeholder="e.g. 350"
          aria-invalid={Boolean(errors.avgOutputTokens)}
          aria-describedby={
            errors.avgOutputTokens
              ? `${idPrefix}-output-tokens-error`
              : `${idPrefix}-output-tokens-desc`
          }
          className={getInputClassName(
            Boolean(errors.avgOutputTokens),
            needsReview('avgOutputTokens'),
          )}
        />
      </FormField>

      {/* 7. Task Type */}
      <FormField
        id={`${idPrefix}-task-type`}
        label="Task type"
        required
        description={getDescription(
          'taskType',
          workload.taskType
            ? TASK_TYPE_DESCRIPTIONS[workload.taskType]
            : 'Primary functional pattern of this workload.',
        )}
        error={errors.taskType}
      >
        <select
          id={`${idPrefix}-task-type`}
          name="taskType"
          value={workload.taskType}
          onChange={(e) => onFieldChange('taskType', e.target.value)}
          onBlur={onFieldBlur}
          aria-invalid={Boolean(errors.taskType)}
          aria-describedby={
            errors.taskType ? `${idPrefix}-task-type-error` : `${idPrefix}-task-type-desc`
          }
          className={getInputClassName(Boolean(errors.taskType), needsReview('taskType'))}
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
        id={`${idPrefix}-quality`}
        label="Quality requirement"
        required
        description={getDescription(
          'qualityRequirement',
          workload.qualityRequirement
            ? QUALITY_DESCRIPTIONS[workload.qualityRequirement]
            : 'Tolerance for smaller or faster model alternatives.',
        )}
        error={errors.qualityRequirement}
      >
        <select
          id={`${idPrefix}-quality`}
          name="qualityRequirement"
          value={workload.qualityRequirement}
          onChange={(e) => onFieldChange('qualityRequirement', e.target.value)}
          onBlur={onFieldBlur}
          aria-invalid={Boolean(errors.qualityRequirement)}
          aria-describedby={
            errors.qualityRequirement
              ? `${idPrefix}-quality-error`
              : `${idPrefix}-quality-desc`
          }
          className={getInputClassName(
            Boolean(errors.qualityRequirement),
            needsReview('qualityRequirement'),
          )}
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
        id={`${idPrefix}-prefix-percent`}
        label="Repeated prompt-prefix (%)"
        required
        description={getDescription(
          'repeatedPromptPrefixPercent',
          'Share of input tokens reused across requests (system instructions, schemas, docs).',
        )}
        error={errors.repeatedPromptPrefixPercent}
      >
        <div className="relative">
          <input
            id={`${idPrefix}-prefix-percent`}
            name="repeatedPromptPrefixPercent"
            type="number"
            inputMode="decimal"
            min={0}
            max={100}
            step="1"
            value={workload.repeatedPromptPrefixPercent}
            onChange={(e) => onFieldChange('repeatedPromptPrefixPercent', e.target.value)}
            onBlur={onFieldBlur}
            placeholder="0 - 100"
            aria-invalid={Boolean(errors.repeatedPromptPrefixPercent)}
            aria-describedby={
              errors.repeatedPromptPrefixPercent
                ? `${idPrefix}-prefix-percent-error`
                : `${idPrefix}-prefix-percent-desc`
            }
            className={`${getInputClassName(
              Boolean(errors.repeatedPromptPrefixPercent),
              needsReview('repeatedPromptPrefixPercent'),
            )} pr-8`}
          />
          <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs font-medium text-slate-400">
            %
          </span>
        </div>
      </FormField>

      {/* 10. Batch Eligible Percentage */}
      <FormField
        id={`${idPrefix}-batch-percent`}
        label="Batch-eligible requests (%)"
        required
        description={getDescription(
          'batchEligiblePercent',
          'Share of traffic that can tolerate asynchronous batch completion (up to 24h).',
        )}
        error={errors.batchEligiblePercent}
      >
        <div className="relative">
          <input
            id={`${idPrefix}-batch-percent`}
            name="batchEligiblePercent"
            type="number"
            inputMode="decimal"
            min={0}
            max={100}
            step="1"
            value={workload.batchEligiblePercent}
            onChange={(e) => onFieldChange('batchEligiblePercent', e.target.value)}
            onBlur={onFieldBlur}
            placeholder="0 - 100"
            aria-invalid={Boolean(errors.batchEligiblePercent)}
            aria-describedby={
              errors.batchEligiblePercent
                ? `${idPrefix}-batch-percent-error`
                : `${idPrefix}-batch-percent-desc`
            }
            className={`${getInputClassName(
              Boolean(errors.batchEligiblePercent),
              needsReview('batchEligiblePercent'),
            )} pr-8`}
          />
          <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs font-medium text-slate-400">
            %
          </span>
        </div>
      </FormField>

      {/* 11. Optional Reference Field */}
      <div className="sm:col-span-2">
        <FormField
          id={`${idPrefix}-monthly-bill`}
          label="Reported monthly API bill (USD)"
          required={false}
          description={getDescription(
            'optionalMonthlyBillUsd',
            'For future reference only. Actual baseline spend will be calculated from token volume and official model pricing.',
          )}
          error={errors.optionalMonthlyBillUsd}
        >
          <div className="relative max-w-xs">
            <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-xs font-medium text-slate-400">
              $
            </span>
            <input
              id={`${idPrefix}-monthly-bill`}
              name="optionalMonthlyBillUsd"
              type="number"
              inputMode="decimal"
              min={0}
              step="0.01"
              value={workload.optionalMonthlyBillUsd}
              onChange={(e) => onFieldChange('optionalMonthlyBillUsd', e.target.value)}
              onBlur={onFieldBlur}
              placeholder="Optional reference amount"
              aria-invalid={Boolean(errors.optionalMonthlyBillUsd)}
              aria-describedby={
                errors.optionalMonthlyBillUsd
                  ? `${idPrefix}-monthly-bill-error`
                  : `${idPrefix}-monthly-bill-desc`
              }
              className={`${getInputClassName(
                Boolean(errors.optionalMonthlyBillUsd),
                needsReview('optionalMonthlyBillUsd'),
              )} pl-7`}
            />
          </div>
        </FormField>
      </div>
    </div>
  );
}
