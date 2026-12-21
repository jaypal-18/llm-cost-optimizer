import { z } from 'zod';
import {
  AI_PROVIDERS,
  QUALITY_REQUIREMENTS,
  TASK_TYPES,
  type WorkloadDraft,
  type WorkloadEditableField,
  type WorkloadEntry,
  type WorkloadFieldErrors,
} from '../types/workload';

function requiredIntegerField(
  label: string,
  options: { min: number; max: number },
) {
  return z
    .string()
    .trim()
    .min(1, `${label} is required.`)
    .refine((value) => /^-?\d+$/.test(value), {
      message: `${label} must be a whole number.`,
    })
    .transform((value) => Number(value))
    .refine((num) => Number.isSafeInteger(num), {
      message: `${label} is out of valid numeric range.`,
    })
    .refine((num) => num >= options.min, {
      message: `${label} must be at least ${options.min.toLocaleString('en-US')}.`,
    })
    .refine((num) => num <= options.max, {
      message: `${label} cannot exceed ${options.max.toLocaleString('en-US')}.`,
    });
}

function percentageField(label: string) {
  return z
    .string()
    .trim()
    .min(1, `${label} is required.`)
    .refine((value) => /^-?\d+(\.\d{1,2})?$/.test(value), {
      message: `${label} must be a number between 0 and 100.`,
    })
    .transform((value) => Number(value))
    .refine((num) => Number.isFinite(num) && num >= 0 && num <= 100, {
      message: `${label} must be between 0 and 100%.`,
    });
}

function optionalPositiveCurrencyField(label: string) {
  return z
    .string()
    .trim()
    .refine((value) => value === '' || /^\d+(\.\d{1,2})?$/.test(value), {
      message: `${label} must be a valid non-negative amount (up to 2 decimals).`,
    })
    .transform((value) => (value === '' ? undefined : Number(value)))
    .refine((num) => num === undefined || (Number.isFinite(num) && num >= 0 && num <= 100_000_000), {
      message: `${label} must be between 0 and 100,000,000.`,
    });
}

export const MAX_WORKLOADS_PER_SUBMISSION = 25;
export const AI_DESCRIPTION_MIN_CHARS = 10;
export const AI_DESCRIPTION_MAX_CHARS = 4000;

export const aiDescriptionSchema = z
  .string()
  .trim()
  .min(1, 'Please enter a workload description.')
  .min(
    AI_DESCRIPTION_MIN_CHARS,
    `Please enter at least ${AI_DESCRIPTION_MIN_CHARS} characters describing your AI workload.`,
  )
  .max(
    AI_DESCRIPTION_MAX_CHARS,
    `Description must be ${AI_DESCRIPTION_MAX_CHARS.toLocaleString('en-US')} characters or fewer.`,
  );

export const workloadDraftSchema = z.object({
  id: z.string().trim().min(1, 'Workload ID is required.').max(120),
  name: z
    .string()
    .trim()
    .min(2, 'Workload name must be at least 2 characters.')
    .max(80, 'Workload name must be 80 characters or fewer.'),
  provider: z.enum(AI_PROVIDERS, {
    error: 'Select an AI provider.',
  }),
  modelIdentifier: z
    .string()
    .trim()
    .min(2, 'Model identifier is required (at least 2 characters).')
    .max(100, 'Model identifier must be 100 characters or fewer.')
    .refine((value) => !/\s/.test(value), {
      message: 'Model identifier cannot contain spaces (e.g. gpt-4o).',
    }),
  monthlyRequests: requiredIntegerField('Monthly request volume', {
    min: 0,
    max: 1_000_000_000,
  }),
  avgInputTokens: requiredIntegerField('Average input tokens', {
    min: 0,
    max: 2_000_000,
  }),
  avgOutputTokens: requiredIntegerField('Average output tokens', {
    min: 0,
    max: 500_000,
  }),
  taskType: z.enum(TASK_TYPES, {
    error: 'Select a task type.',
  }),
  qualityRequirement: z.enum(QUALITY_REQUIREMENTS, {
    error: 'Select a quality requirement.',
  }),
  repeatedPromptPrefixPercent: percentageField('Repeated prompt-prefix percentage'),
  batchEligiblePercent: percentageField('Batch-eligible percentage'),
  optionalMonthlyBillUsd: optionalPositiveCurrencyField('Reference monthly bill'),
}).strict();

export const workloadCollectionSchema = z
  .array(workloadDraftSchema)
  .min(1, 'Add at least one AI workload to continue.')
  .max(
    MAX_WORKLOADS_PER_SUBMISSION,
    `You can analyze up to ${MAX_WORKLOADS_PER_SUBMISSION} workloads per submission.`,
  );

export interface WorkloadValidationResult {
  validEntries: WorkloadEntry[];
  errorsById: Record<string, WorkloadFieldErrors>;
  hasErrors: boolean;
}

export function validateWorkloadDraft(draft: WorkloadDraft): {
  data?: WorkloadEntry;
  errors: WorkloadFieldErrors;
} {
  const result = workloadDraftSchema.safeParse(draft);
  if (result.success) {
    return {
      data: result.data,
      errors: {},
    };
  }

  const errors: WorkloadFieldErrors = {};
  for (const issue of result.error.issues) {
    const field = issue.path[0];
    if (typeof field === 'string' && field !== 'id') {
      const typedField = field as WorkloadEditableField;
      if (!errors[typedField]) {
        errors[typedField] = issue.message;
      }
    }
  }

  return { errors };
}

export function validateWorkloads(drafts: WorkloadDraft[]): WorkloadValidationResult {
  const errorsById: Record<string, WorkloadFieldErrors> = {};
  const validEntries: WorkloadEntry[] = [];
  let hasErrors = false;

  for (const draft of drafts) {
    const { data, errors } = validateWorkloadDraft(draft);
    if (data) {
      validEntries.push(data);
    } else {
      hasErrors = true;
      errorsById[draft.id] = errors;
    }
  }

  return {
    validEntries,
    errorsById,
    hasErrors,
  };
}
