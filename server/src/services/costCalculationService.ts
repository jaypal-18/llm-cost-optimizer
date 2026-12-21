import type { ModelPricingRecord, WorkloadCostResult } from '../types/analysis.js';
import type { WorkloadEntry } from '../types/workload.js';
import {
  computeTokenCostPico,
  picoUsdToNumber,
  usdToPicoUsd,
} from '../utils/moneyMath.js';
import {
  findModelPricing,
  getPricingMetadata,
  hasCalculableStandardPricing,
} from './pricingService.js';

export interface ExactWorkloadCostComputation {
  result: WorkloadCostResult;
  pricingRecord: ModelPricingRecord | null;
  monthlyInputTokensBigInt: bigint;
  monthlyOutputTokensBigInt: bigint;
  monthlyInputCostPico: bigint;
  monthlyOutputCostPico: bigint;
  monthlyTotalCostPico: bigint;
  annualTotalCostPico: bigint;
}

export interface ExactAggregateCostResult {
  pricingVersion: string;
  pricingVerifiedDate: string;
  workloads: ExactWorkloadCostComputation[];
  totalMonthlyRequests: bigint;
  totalMonthlyInputTokens: bigint;
  totalMonthlyOutputTokens: bigint;
  totalMonthlyInputCostPico: bigint;
  totalMonthlyOutputCostPico: bigint;
  totalMonthlyCostPico: bigint;
  totalAnnualCostPico: bigint;
  reportedReferenceBillTotalPico: bigint;
  reportedReferenceBillWorkloadCount: number;
  calculatedCount: number;
  unavailablePricingCount: number;
  invalidCount: number;
  deprecatedCount: number;
}

function validateWorkloadNumbers(workload: WorkloadEntry): string | null {
  if (!Number.isSafeInteger(workload.monthlyRequests) || workload.monthlyRequests < 0) {
    return 'Monthly requests must be a non-negative whole number.';
  }
  if (!Number.isSafeInteger(workload.avgInputTokens) || workload.avgInputTokens < 0) {
    return 'Average input tokens must be a non-negative whole number.';
  }
  if (!Number.isSafeInteger(workload.avgOutputTokens) || workload.avgOutputTokens < 0) {
    return 'Average output tokens must be a non-negative whole number.';
  }
  if (
    !Number.isFinite(workload.repeatedPromptPrefixPercent) ||
    workload.repeatedPromptPrefixPercent < 0 ||
    workload.repeatedPromptPrefixPercent > 100
  ) {
    return 'Repeated prompt-prefix percentage must be between 0 and 100.';
  }
  if (
    !Number.isFinite(workload.batchEligiblePercent) ||
    workload.batchEligiblePercent < 0 ||
    workload.batchEligiblePercent > 100
  ) {
    return 'Batch-eligible percentage must be between 0 and 100.';
  }
  if (
    workload.optionalMonthlyBillUsd !== undefined &&
    (!Number.isFinite(workload.optionalMonthlyBillUsd) || workload.optionalMonthlyBillUsd < 0)
  ) {
    return 'Reported reference monthly bill must be a non-negative number.';
  }
  return null;
}

/**
 * Deterministic, pure cost calculation for a single workload.
 * Keeps all intermediate arithmetic in exact BigInt picodollars.
 */
export function calculateWorkloadCost(
  workload: WorkloadEntry,
): ExactWorkloadCostComputation {
  const inputError = validateWorkloadNumbers(workload);
  const optionalBillProp =
    workload.optionalMonthlyBillUsd !== undefined
      ? { optionalMonthlyBillUsd: workload.optionalMonthlyBillUsd }
      : {};

  if (inputError !== null) {
    return {
      result: {
        workloadId: workload.id,
        name: workload.name,
        provider: workload.provider,
        modelIdentifier: workload.modelIdentifier,
        resolvedModelIdentifier: null,
        displayName: null,
        taskType: workload.taskType,
        qualityRequirement: workload.qualityRequirement,
        monthlyRequests: workload.monthlyRequests,
        avgInputTokens: workload.avgInputTokens,
        avgOutputTokens: workload.avgOutputTokens,
        repeatedPromptPrefixPercent: workload.repeatedPromptPrefixPercent,
        batchEligiblePercent: workload.batchEligiblePercent,
        ...optionalBillProp,
        monthlyInputTokens: 0,
        monthlyOutputTokens: 0,
        calculationStatus: 'invalid_input',
        pricingStatus: 'unavailable',
        pricingError: inputError,
        inputPricePer1MUsd: null,
        outputPricePer1MUsd: null,
        cachedInputPricePer1MUsd: null,
        batchInputPricePer1MUsd: null,
        batchOutputPricePer1MUsd: null,
        monthlyInputCostUsd: 0,
        monthlyOutputCostUsd: 0,
        monthlyTotalCostUsd: 0,
        annualTotalCostUsd: 0,
      },
      pricingRecord: null,
      monthlyInputTokensBigInt: 0n,
      monthlyOutputTokensBigInt: 0n,
      monthlyInputCostPico: 0n,
      monthlyOutputCostPico: 0n,
      monthlyTotalCostPico: 0n,
      annualTotalCostPico: 0n,
    };
  }

  const monthlyInputTokensBigInt = BigInt(workload.monthlyRequests) * BigInt(workload.avgInputTokens);
  const monthlyOutputTokensBigInt =
    BigInt(workload.monthlyRequests) * BigInt(workload.avgOutputTokens);

  const pricingRecord = findModelPricing(workload.provider, workload.modelIdentifier);

  if (!hasCalculableStandardPricing(pricingRecord)) {
    const metadata = getPricingMetadata();
    const errorMessage =
      pricingRecord !== null
        ? pricingRecord.statusNote ||
          `Pricing for ${workload.provider}/${workload.modelIdentifier} is currently unavailable and cannot be calculated.`
        : `No verified official pricing found for ${workload.provider} model "${workload.modelIdentifier}". This workload cannot be calculated until an official price is available.`;

    return {
      result: {
        workloadId: workload.id,
        name: workload.name,
        provider: workload.provider,
        modelIdentifier: workload.modelIdentifier,
        resolvedModelIdentifier: pricingRecord?.modelIdentifier ?? null,
        displayName: pricingRecord?.displayName ?? null,
        taskType: workload.taskType,
        qualityRequirement: workload.qualityRequirement,
        monthlyRequests: workload.monthlyRequests,
        avgInputTokens: workload.avgInputTokens,
        avgOutputTokens: workload.avgOutputTokens,
        repeatedPromptPrefixPercent: workload.repeatedPromptPrefixPercent,
        batchEligiblePercent: workload.batchEligiblePercent,
        ...optionalBillProp,
        monthlyInputTokens: Number(monthlyInputTokensBigInt),
        monthlyOutputTokens: Number(monthlyOutputTokensBigInt),
        calculationStatus: 'pricing_unavailable',
        pricingStatus: 'unavailable',
        pricingError: errorMessage,
        ...(pricingRecord?.sourceUrl ? { pricingSourceUrl: pricingRecord.sourceUrl } : {}),
        pricingVerifiedDate: pricingRecord?.verifiedDate ?? metadata.verifiedDate,
        ...(pricingRecord?.statusNote ? { pricingStatusNote: pricingRecord.statusNote } : {}),
        inputPricePer1MUsd: null,
        outputPricePer1MUsd: null,
        cachedInputPricePer1MUsd: null,
        batchInputPricePer1MUsd: null,
        batchOutputPricePer1MUsd: null,
        monthlyInputCostUsd: 0,
        monthlyOutputCostUsd: 0,
        monthlyTotalCostUsd: 0,
        annualTotalCostUsd: 0,
      },
      pricingRecord,
      monthlyInputTokensBigInt,
      monthlyOutputTokensBigInt,
      monthlyInputCostPico: 0n,
      monthlyOutputCostPico: 0n,
      monthlyTotalCostPico: 0n,
      annualTotalCostPico: 0n,
    };
  }

  const monthlyInputCostPico = computeTokenCostPico(
    monthlyInputTokensBigInt,
    pricingRecord.inputPricePer1MUsd,
  );
  const monthlyOutputCostPico = computeTokenCostPico(
    monthlyOutputTokensBigInt,
    pricingRecord.outputPricePer1MUsd,
  );
  const monthlyTotalCostPico = monthlyInputCostPico + monthlyOutputCostPico;
  const annualTotalCostPico = monthlyTotalCostPico * 12n;

  return {
    result: {
      workloadId: workload.id,
      name: workload.name,
      provider: workload.provider,
      modelIdentifier: workload.modelIdentifier,
      resolvedModelIdentifier: pricingRecord.modelIdentifier,
      displayName: pricingRecord.displayName,
      taskType: workload.taskType,
      qualityRequirement: workload.qualityRequirement,
      monthlyRequests: workload.monthlyRequests,
      avgInputTokens: workload.avgInputTokens,
      avgOutputTokens: workload.avgOutputTokens,
      repeatedPromptPrefixPercent: workload.repeatedPromptPrefixPercent,
      batchEligiblePercent: workload.batchEligiblePercent,
      ...optionalBillProp,
      monthlyInputTokens: Number(monthlyInputTokensBigInt),
      monthlyOutputTokens: Number(monthlyOutputTokensBigInt),
      calculationStatus: 'calculated',
      pricingStatus: pricingRecord.status,
      pricingSourceUrl: pricingRecord.sourceUrl,
      pricingVerifiedDate: pricingRecord.verifiedDate,
      ...(pricingRecord.statusNote ? { pricingStatusNote: pricingRecord.statusNote } : {}),
      inputPricePer1MUsd: pricingRecord.inputPricePer1MUsd,
      outputPricePer1MUsd: pricingRecord.outputPricePer1MUsd,
      cachedInputPricePer1MUsd: pricingRecord.cachedInputPricePer1MUsd,
      batchInputPricePer1MUsd: pricingRecord.batchInputPricePer1MUsd,
      batchOutputPricePer1MUsd: pricingRecord.batchOutputPricePer1MUsd,
      monthlyInputCostUsd: picoUsdToNumber(monthlyInputCostPico, 6),
      monthlyOutputCostUsd: picoUsdToNumber(monthlyOutputCostPico, 6),
      monthlyTotalCostUsd: picoUsdToNumber(monthlyTotalCostPico, 6),
      annualTotalCostUsd: picoUsdToNumber(annualTotalCostPico, 6),
    },
    pricingRecord,
    monthlyInputTokensBigInt,
    monthlyOutputTokensBigInt,
    monthlyInputCostPico,
    monthlyOutputCostPico,
    monthlyTotalCostPico,
    annualTotalCostPico,
  };
}

/**
 * Calculate and aggregate costs across multiple workloads without intermediate rounding.
 */
export function calculateWorkloadsAggregate(
  workloads: readonly WorkloadEntry[],
): ExactAggregateCostResult {
  const metadata = getPricingMetadata();
  const computedWorkloads: ExactWorkloadCostComputation[] = [];

  let totalMonthlyRequests = 0n;
  let totalMonthlyInputTokens = 0n;
  let totalMonthlyOutputTokens = 0n;
  let totalMonthlyInputCostPico = 0n;
  let totalMonthlyOutputCostPico = 0n;
  let totalMonthlyCostPico = 0n;
  let reportedReferenceBillTotalPico = 0n;
  let reportedReferenceBillWorkloadCount = 0;
  let calculatedCount = 0;
  let unavailablePricingCount = 0;
  let invalidCount = 0;
  let deprecatedCount = 0;

  for (const workload of workloads) {
    const computed = calculateWorkloadCost(workload);
    computedWorkloads.push(computed);

    if (computed.result.calculationStatus === 'invalid_input') {
      invalidCount += 1;
      continue;
    }

    totalMonthlyRequests += BigInt(workload.monthlyRequests);
    totalMonthlyInputTokens += computed.monthlyInputTokensBigInt;
    totalMonthlyOutputTokens += computed.monthlyOutputTokensBigInt;

    if (workload.optionalMonthlyBillUsd !== undefined) {
      reportedReferenceBillTotalPico += usdToPicoUsd(workload.optionalMonthlyBillUsd);
      reportedReferenceBillWorkloadCount += 1;
    }

    if (computed.result.calculationStatus === 'pricing_unavailable') {
      unavailablePricingCount += 1;
      continue;
    }

    calculatedCount += 1;
    if (computed.result.pricingStatus === 'deprecated') {
      deprecatedCount += 1;
    }

    totalMonthlyInputCostPico += computed.monthlyInputCostPico;
    totalMonthlyOutputCostPico += computed.monthlyOutputCostPico;
    totalMonthlyCostPico += computed.monthlyTotalCostPico;
  }

  return {
    pricingVersion: metadata.version,
    pricingVerifiedDate: metadata.verifiedDate,
    workloads: computedWorkloads,
    totalMonthlyRequests,
    totalMonthlyInputTokens,
    totalMonthlyOutputTokens,
    totalMonthlyInputCostPico,
    totalMonthlyOutputCostPico,
    totalMonthlyCostPico,
    totalAnnualCostPico: totalMonthlyCostPico * 12n,
    reportedReferenceBillTotalPico,
    reportedReferenceBillWorkloadCount,
    calculatedCount,
    unavailablePricingCount,
    invalidCount,
    deprecatedCount,
  };
}
