import { z } from 'zod';
import { env } from '../config/env.js';
import {
  AI_PROVIDERS,
  QUALITY_REQUIREMENTS,
  TASK_TYPES,
  type ExtractedWorkloadData,
  type WorkloadEditableField,
  type WorkloadEntry,
  type WorkloadFieldErrors,
} from '../types/workload.js';

export const MAX_WORKLOADS_PER_SUBMISSION = 25;

export const REQUIRED_WORKLOAD_FIELDS: readonly WorkloadEditableField[] = [
  'name',
  'provider',
  'modelIdentifier',
  'monthlyRequests',
  'avgInputTokens',
  'avgOutputTokens',
  'taskType',
  'qualityRequirement',
  'repeatedPromptPrefixPercent',
  'batchEligiblePercent',
] as const;

export const WORKLOAD_EDITABLE_FIELDS: readonly WorkloadEditableField[] = [
  ...REQUIRED_WORKLOAD_FIELDS,
  'optionalMonthlyBillUsd',
] as const;

function requiredIntegerField(
  label: string,
  options: { min: number; max: number },
) {
  return z
    .string({ error: `${label} is required.` })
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
    .string({ error: `${label} is required.` })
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
    .string({ error: `${label} must be a string.` })
    .trim()
    .refine((value) => value === '' || /^\d+(\.\d{1,2})?$/.test(value), {
      message: `${label} must be a valid non-negative amount (up to 2 decimals).`,
    })
    .transform((value) => (value === '' ? undefined : Number(value)))
    .refine(
      (num) => num === undefined || (Number.isFinite(num) && num >= 0 && num <= 100_000_000),
      {
        message: `${label} must be between 0 and 100,000,000.`,
      },
    );
}

export const workloadDraftSchema = z
  .object({
    id: z.string().trim().min(1, 'Workload ID is required.').max(120),
    name: z
      .string({ error: 'Workload name is required.' })
      .trim()
      .min(2, 'Workload name must be at least 2 characters.')
      .max(80, 'Workload name must be 80 characters or fewer.'),
    provider: z.enum(AI_PROVIDERS, {
      error: 'Select an AI provider.',
    }),
    modelIdentifier: z
      .string({ error: 'Model identifier is required.' })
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
  })
  .strict();

export const validateWorkloadsPayloadSchema = z
  .object({
    workloads: z
      .array(z.record(z.string(), z.unknown()), {
        error: 'Workloads must be provided as an array.',
      })
      .min(1, 'Add at least one AI workload to continue.')
      .max(
        MAX_WORKLOADS_PER_SUBMISSION,
        `You can analyze up to ${MAX_WORKLOADS_PER_SUBMISSION} workloads per submission.`,
      ),
  })
  .strict();

export const aiParseRequestSchema = z
  .object({
    description: z
      .string({ error: 'Please provide a workload description.' })
      .trim()
      .min(1, 'Please provide a workload description.')
      .min(10, 'Description must be at least 10 characters long.')
      .max(
        env.aiDescriptionMaxChars,
        `Description must be ${env.aiDescriptionMaxChars.toLocaleString('en-US')} characters or fewer.`,
      ),
  })
  .strict();

const editableFieldEnum = z.enum([
  'name',
  'provider',
  'modelIdentifier',
  'monthlyRequests',
  'avgInputTokens',
  'avgOutputTokens',
  'taskType',
  'qualityRequirement',
  'repeatedPromptPrefixPercent',
  'batchEligiblePercent',
  'optionalMonthlyBillUsd',
]);

export const aiExtractionResponseSchema = z
  .object({
    extractedWorkload: z
      .object({
        name: z.string().trim().min(2).max(80).nullable(),
        provider: z.enum(AI_PROVIDERS).nullable(),
        modelIdentifier: z
          .string()
          .trim()
          .min(2)
          .max(100)
          .refine((value) => !/\s/.test(value), {
            message: 'Model identifier cannot contain whitespace.',
          })
          .nullable(),
        monthlyRequests: z.number().int().min(1).max(1_000_000_000).nullable(),
        avgInputTokens: z.number().int().min(0).max(2_000_000).nullable(),
        avgOutputTokens: z.number().int().min(0).max(500_000).nullable(),
        taskType: z.enum(TASK_TYPES).nullable(),
        qualityRequirement: z.enum(QUALITY_REQUIREMENTS).nullable(),
        repeatedPromptPrefixPercent: z
          .number()
          .min(0)
          .max(100)
          .refine((num) => Number.isFinite(num))
          .nullable(),
        batchEligiblePercent: z
          .number()
          .min(0)
          .max(100)
          .refine((num) => Number.isFinite(num))
          .nullable(),
        optionalMonthlyBillUsd: z
          .number()
          .min(0)
          .max(100_000_000)
          .refine((num) => Number.isFinite(num))
          .nullable(),
      })
      .strict(),
    flaggedFields: z
      .array(
        z
          .object({
            field: editableFieldEnum,
            reason: z.string().trim().min(1).max(240),
          })
          .strict(),
      )
      .max(11),
    summaryNotes: z.array(z.string().trim().min(1).max(240)).max(6),
  })
  .strict();

export function computeMissingFields(
  extracted: ExtractedWorkloadData,
): WorkloadEditableField[] {
  return REQUIRED_WORKLOAD_FIELDS.filter((field) => extracted[field] === null);
}

export interface ServerWorkloadValidationResult {
  validEntries: WorkloadEntry[];
  errorsById: Record<string, WorkloadFieldErrors>;
  hasErrors: boolean;
  malformedError?: string;
}

export function validateWorkloadCollection(
  rawWorkloads: Record<string, unknown>[],
): ServerWorkloadValidationResult {
  const validEntries: WorkloadEntry[] = [];
  const errorsById: Record<string, WorkloadFieldErrors> = {};
  let hasErrors = false;

  for (let index = 0; index < rawWorkloads.length; index += 1) {
    const rawItem = rawWorkloads[index];
    if (!rawItem || typeof rawItem.id !== 'string' || rawItem.id.trim().length === 0) {
      return {
        validEntries: [],
        errorsById: {},
        hasErrors: true,
        malformedError: `Workload item at index ${index} is missing a valid string id.`,
      };
    }

    const result = workloadDraftSchema.safeParse(rawItem);
    if (result.success) {
      validEntries.push(result.data);
      continue;
    }

    hasErrors = true;
    const cardErrors: WorkloadFieldErrors = {};
    for (const issue of result.error.issues) {
      const field = issue.path[0];
      if (typeof field === 'string' && field !== 'id') {
        const typedField = field as WorkloadEditableField;
        if (!cardErrors[typedField]) {
          cardErrors[typedField] = issue.message;
        }
      } else if (issue.code === 'unrecognized_keys') {
        return {
          validEntries: [],
          errorsById: {},
          hasErrors: true,
          malformedError: 'Workload payload contains unexpected fields.',
        };
      }
    }

    errorsById[rawItem.id] = cardErrors;
  }

  return {
    validEntries,
    errorsById,
    hasErrors,
  };
}
