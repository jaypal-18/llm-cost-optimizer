import type { Request, Response } from 'express';
import { analyzeCalculatePayloadSchema } from '../schemas/analysisSchema.js';
import { validateWorkloadCollection } from '../schemas/workloadSchema.js';
import { runFullCostAnalysis } from '../services/optimizationService.js';
import { getPricingCatalogue, getPricingMetadata } from '../services/pricingService.js';
import type { AnalysisOptions } from '../types/analysis.js';

export function getPricingCatalogueController(_req: Request, res: Response): void {
  const metadata = getPricingMetadata();
  const catalogue = getPricingCatalogue();

  res.status(200).json({
    version: metadata.version,
    verifiedDate: metadata.verifiedDate,
    currency: 'USD',
    unit: 'per_1m_tokens',
    count: catalogue.length,
    models: catalogue,
  });
}

function stripUndefinedOptions(
  raw: Record<string, unknown> | undefined,
): Partial<AnalysisOptions> | undefined {
  if (!raw) {
    return undefined;
  }
  const cleaned: Partial<AnalysisOptions> = {};
  if (typeof raw.enableModelDowngrade === 'boolean') {
    cleaned.enableModelDowngrade = raw.enableModelDowngrade;
  }
  if (typeof raw.enablePromptCaching === 'boolean') {
    cleaned.enablePromptCaching = raw.enablePromptCaching;
  }
  if (typeof raw.cacheHitRateAssumptionPercent === 'number') {
    cleaned.cacheHitRateAssumptionPercent = raw.cacheHitRateAssumptionPercent;
  }
  if (typeof raw.enableBatchProcessing === 'boolean') {
    cleaned.enableBatchProcessing = raw.enableBatchProcessing;
  }
  if (typeof raw.enableIntelligentRouting === 'boolean') {
    cleaned.enableIntelligentRouting = raw.enableIntelligentRouting;
  }
  if (typeof raw.routingSimpleTrafficPercent === 'number') {
    cleaned.routingSimpleTrafficPercent = raw.routingSimpleTrafficPercent;
  }
  if (typeof raw.enableCommittedCapacityDiscount === 'boolean') {
    cleaned.enableCommittedCapacityDiscount = raw.enableCommittedCapacityDiscount;
  }
  if (typeof raw.committedCapacityDiscountPercent === 'number') {
    cleaned.committedCapacityDiscountPercent = raw.committedCapacityDiscountPercent;
  }
  return cleaned;
}

export function calculateAnalysisController(req: Request, res: Response): void {
  const payloadResult = analyzeCalculatePayloadSchema.safeParse(req.body);

  if (!payloadResult.success) {
    const message =
      payloadResult.error.issues[0]?.message ?? 'Invalid analysis request payload.';

    res.status(400).json({
      error: {
        code: 'INVALID_ANALYSIS_PAYLOAD',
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
      error: {
        code: 'VALIDATION_ERROR',
        message: `Validation failed for ${errorCardCount} ${errorCardCount === 1 ? 'workload' : 'workloads'}.`,
        formError: 'Please fix the highlighted validation errors before running analysis.',
        errorsById: validation.errorsById,
      },
    });
    return;
  }

  const cleanedOptions = stripUndefinedOptions(payloadResult.data.options);
  const analysis = runFullCostAnalysis(validation.validEntries, cleanedOptions);

  res.status(200).json({
    data: analysis,
  });
}
