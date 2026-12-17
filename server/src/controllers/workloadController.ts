import type { Request, Response } from 'express';
import {
  validateWorkloadCollection,
  validateWorkloadsPayloadSchema,
} from '../schemas/workloadSchema.js';

export function validateWorkloadsController(req: Request, res: Response): void {
  const payloadResult = validateWorkloadsPayloadSchema.safeParse(req.body);

  if (!payloadResult.success) {
    const message =
      payloadResult.error.issues[0]?.message ?? 'Invalid workloads submission payload.';

    res.status(400).json({
      valid: false,
      error: {
        code: 'INVALID_WORKLOAD_PAYLOAD',
        message,
        formError: message,
        errorsById: {},
      },
    });
    return;
  }

  const validation = validateWorkloadCollection(payloadResult.data.workloads);

  if (validation.malformedError) {
    res.status(400).json({
      valid: false,
      error: {
        code: 'MALFORMED_WORKLOAD_ITEM',
        message: validation.malformedError,
        formError: validation.malformedError,
        errorsById: {},
      },
    });
    return;
  }

  if (validation.hasErrors) {
    const errorCardCount = Object.keys(validation.errorsById).length;
    res.status(400).json({
      valid: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: `Validation failed for ${errorCardCount} ${errorCardCount === 1 ? 'workload' : 'workloads'}.`,
        formError: 'Please fix the highlighted validation errors before continuing.',
        errorsById: validation.errorsById,
      },
    });
    return;
  }

  const totalMonthlyRequests = validation.validEntries.reduce(
    (sum, item) => sum + item.monthlyRequests,
    0,
  );
  const totalMonthlyInputTokens = validation.validEntries.reduce(
    (sum, item) => sum + item.monthlyRequests * item.avgInputTokens,
    0,
  );
  const totalMonthlyOutputTokens = validation.validEntries.reduce(
    (sum, item) => sum + item.monthlyRequests * item.avgOutputTokens,
    0,
  );

  res.status(200).json({
    valid: true,
    workloads: validation.validEntries,
    summary: {
      workloadCount: validation.validEntries.length,
      totalMonthlyRequests,
      totalMonthlyInputTokens,
      totalMonthlyOutputTokens,
    },
  });
}
