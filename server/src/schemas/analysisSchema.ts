import { z } from 'zod';
import { MAX_WORKLOADS_PER_SUBMISSION } from './workloadSchema.js';

export const analysisOptionsSchema = z
  .object({
    enableModelDowngrade: z.boolean().optional(),
    enablePromptCaching: z.boolean().optional(),
    cacheHitRateAssumptionPercent: z
      .number()
      .min(0, 'Cache hit rate assumption must be at least 0%.')
      .max(100, 'Cache hit rate assumption cannot exceed 100%.')
      .refine((v) => Number.isFinite(v), 'Cache hit rate must be a finite number.')
      .optional(),
    enableBatchProcessing: z.boolean().optional(),
    enableIntelligentRouting: z.boolean().optional(),
    routingSimpleTrafficPercent: z
      .number()
      .min(0, 'Routing simple traffic percentage must be at least 0%.')
      .max(100, 'Routing simple traffic percentage cannot exceed 100%.')
      .refine((v) => Number.isFinite(v), 'Routing percentage must be a finite number.')
      .optional(),
    enableCommittedCapacityDiscount: z.boolean().optional(),
    committedCapacityDiscountPercent: z
      .number()
      .min(0, 'Committed capacity discount must be at least 0%.')
      .max(50, 'Committed capacity discount cannot exceed 50%.')
      .refine((v) => Number.isFinite(v), 'Discount percentage must be a finite number.')
      .optional(),
  })
  .strict();

export const analyzeCalculatePayloadSchema = z
  .object({
    workloads: z
      .array(z.record(z.string(), z.unknown()), {
        error: 'Workloads must be provided as an array.',
      })
      .min(1, 'Add at least one AI workload to analyze.')
      .max(
        MAX_WORKLOADS_PER_SUBMISSION,
        `You can analyze up to ${MAX_WORKLOADS_PER_SUBMISSION} workloads per submission.`,
      ),
    options: analysisOptionsSchema.optional(),
  })
  .strict();
