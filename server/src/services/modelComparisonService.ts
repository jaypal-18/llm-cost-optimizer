import type {
  CapabilityTier,
  ModelComparisonRow,
  ModelPricingRecord,
  ModelSuitability,
} from '../types/analysis.js';
import type { QualityRequirement, TaskType, WorkloadEntry } from '../types/workload.js';
import {
  computePercentNumber,
  computeTokenCostPico,
  picoUsdToNumber,
} from '../utils/moneyMath.js';
import {
  findModelByIdentifier,
  getActiveVerifiedModels,
  hasCalculableStandardPricing,
} from './pricingService.js';

const TIER_RANK: Record<CapabilityTier, number> = {
  economy: 1,
  balanced: 2,
  flagship: 3,
};

function getMinimumTierForQuality(quality: QualityRequirement): CapabilityTier {
  switch (quality) {
    case 'Highest quality':
      return 'flagship';
    case 'Balanced':
      return 'balanced';
    case 'Cost-sensitive':
      return 'economy';
  }
}

export interface EvaluatedCandidate {
  record: ModelPricingRecord & { inputPricePer1MUsd: number; outputPricePer1MUsd: number };
  monthlyInputCostPico: bigint;
  monthlyOutputCostPico: bigint;
  monthlyTotalCostPico: bigint;
  row: ModelComparisonRow;
}

export interface ModelComparisonOutcome {
  rows: ModelComparisonRow[];
  recommendedCandidate: EvaluatedCandidate | null;
  cheapestEconomyCandidate: EvaluatedCandidate | null;
}

function classifySuitability(options: {
  candidate: ModelPricingRecord;
  currentRecord: ModelPricingRecord | null;
  taskType: TaskType;
  qualityRequirement: QualityRequirement;
  candidateCostPico: bigint;
  currentCostPico: bigint | null;
}): { suitability: ModelSuitability; reason: string } {
  const {
    candidate,
    currentRecord,
    taskType,
    qualityRequirement,
    candidateCostPico,
    currentCostPico,
  } = options;

  if (
    currentRecord &&
    candidate.provider === currentRecord.provider &&
    candidate.modelIdentifier === currentRecord.modelIdentifier
  ) {
    return {
      suitability: 'current',
      reason: 'Currently configured model for this workload.',
    };
  }

  const taskSupported = candidate.suitableTasks.includes(taskType);
  if (!taskSupported) {
    return {
      suitability: 'downgrade_risk',
      reason: `Not listed as a primary fit for "${taskType}" tasks; run task-specific evals before considering.`,
    };
  }

  const minTier = getMinimumTierForQuality(qualityRequirement);
  const meetsQualityTier = TIER_RANK[candidate.capabilityTier] >= TIER_RANK[minTier];

  if (!meetsQualityTier) {
    return {
      suitability: 'downgrade_risk',
      reason: `Lower capability tier (${candidate.capabilityTier}) than requested "${qualityRequirement}" tier (minimum ${minTier}). Evaluate quality impact before switching.`,
    };
  }

  if (currentCostPico === null) {
    return {
      suitability: 'suitable',
      reason: `Active verified ${candidate.capabilityTier}-tier option compatible with ${taskType} tasks.`,
    };
  }

  if (candidateCostPico < currentCostPico) {
    return {
      suitability: 'suitable',
      reason: `Meets "${qualityRequirement}" tier requirement (${candidate.capabilityTier}) at lower estimated monthly cost.`,
    };
  }

  return {
    suitability: 'upgrade_option',
    reason: `Meets "${qualityRequirement}" tier requirement but is more expensive than the current model at this token volume.`,
  };
}

/**
 * Compare a workload against active verified models in the official pricing catalogue.
 * Never invents numerical benchmark scores; relies on documented capability tiers and qualitative trade-offs.
 */
export function buildModelComparison(options: {
  workload: WorkloadEntry;
  currentRecord: ModelPricingRecord | null;
  monthlyInputTokensBigInt: bigint;
  monthlyOutputTokensBigInt: bigint;
  currentMonthlyCostPico: bigint | null;
}): ModelComparisonOutcome {
  const {
    workload,
    currentRecord,
    monthlyInputTokensBigInt,
    monthlyOutputTokensBigInt,
    currentMonthlyCostPico,
  } = options;

  const activeModels = getActiveVerifiedModels();
  const candidates: EvaluatedCandidate[] = [];

  for (const model of activeModels) {
    if (!hasCalculableStandardPricing(model)) {
      continue;
    }

    const monthlyInputCostPico = computeTokenCostPico(
      monthlyInputTokensBigInt,
      model.inputPricePer1MUsd,
    );
    const monthlyOutputCostPico = computeTokenCostPico(
      monthlyOutputTokensBigInt,
      model.outputPricePer1MUsd,
    );
    const monthlyTotalCostPico = monthlyInputCostPico + monthlyOutputCostPico;

    const savingsPico =
      currentMonthlyCostPico !== null ? currentMonthlyCostPico - monthlyTotalCostPico : null;
    const isCurrent =
      currentRecord !== null &&
      model.provider === currentRecord.provider &&
      model.modelIdentifier === currentRecord.modelIdentifier;

    const { suitability, reason } = classifySuitability({
      candidate: model,
      currentRecord,
      taskType: workload.taskType,
      qualityRequirement: workload.qualityRequirement,
      candidateCostPico: monthlyTotalCostPico,
      currentCostPico: currentMonthlyCostPico,
    });

    const contextWarning =
      model.contextWindowTokens !== null && workload.avgInputTokens > model.contextWindowTokens
        ? ` Warning: avg input (${workload.avgInputTokens.toLocaleString('en-US')}) exceeds documented context window (${model.contextWindowTokens.toLocaleString('en-US')}).`
        : '';

    const crossProviderNote =
      currentRecord !== null && model.provider !== currentRecord.provider
        ? ` Switching from ${currentRecord.provider} to ${model.provider} requires prompt regression testing and privacy/compliance review.`
        : '';

    const row: ModelComparisonRow = {
      provider: model.provider,
      modelIdentifier: model.modelIdentifier,
      displayName: model.displayName,
      capabilityTier: model.capabilityTier,
      inputPricePer1MUsd: model.inputPricePer1MUsd,
      outputPricePer1MUsd: model.outputPricePer1MUsd,
      cachedInputPricePer1MUsd: model.cachedInputPricePer1MUsd,
      batchDiscountPercent: model.batchDiscountPercent,
      estimatedMonthlyCostUsd: picoUsdToNumber(monthlyTotalCostPico, 6),
      estimatedMonthlySavingsUsd:
        savingsPico !== null && !isCurrent ? picoUsdToNumber(savingsPico, 6) : 0,
      savingsPercent:
        savingsPico !== null && currentMonthlyCostPico !== null && currentMonthlyCostPico > 0n
          ? isCurrent
            ? 0
            : Number(
                (savingsPico >= 0n
                  ? computePercentNumber(savingsPico, currentMonthlyCostPico)
                  : -computePercentNumber(-savingsPico, currentMonthlyCostPico)
                ).toFixed(2),
              )
          : null,
      suitability,
      suitabilityReason: `${reason}${contextWarning}`,
      tradeOffs: `${model.qualityNotes}${crossProviderNote}`,
      pricingStatus: model.status,
      sourceUrl: model.sourceUrl,
      qualitySourceUrl: model.qualitySourceUrl,
      verifiedDate: model.verifiedDate,
    };

    candidates.push({
      record: model,
      monthlyInputCostPico,
      monthlyOutputCostPico,
      monthlyTotalCostPico,
      row,
    });
  }

  // Sort eligible recommendations:
  // 1. Respect context window if known.
  // 2. Respect quality tier and task type.
  // 3. Prefer strictly cheaper models; slight preference for same provider when tied or if current model is deprecated replacement.
  let recommendedCandidate: EvaluatedCandidate | null = null;
  if (currentMonthlyCostPico !== null) {
    const eligibleCheaper = candidates.filter((cand) => {
      if (cand.row.suitability !== 'suitable') {
        return false;
      }
      if (
        cand.record.contextWindowTokens !== null &&
        workload.avgInputTokens > cand.record.contextWindowTokens
      ) {
        return false;
      }
      return cand.monthlyTotalCostPico < currentMonthlyCostPico;
    });

    eligibleCheaper.sort((a, b) => {
      // Strongly prefer official replacement if current model is deprecated.
      if (currentRecord?.recommendedReplacementId) {
        const aIsRepl = a.record.modelIdentifier === currentRecord.recommendedReplacementId;
        const bIsRepl = b.record.modelIdentifier === currentRecord.recommendedReplacementId;
        if (aIsRepl !== bIsRepl) {
          return aIsRepl ? -1 : 1;
        }
      }
      if (a.monthlyTotalCostPico !== b.monthlyTotalCostPico) {
        return a.monthlyTotalCostPico < b.monthlyTotalCostPico ? -1 : 1;
      }
      // Tie-break: prefer same provider to minimize migration friction
      const aSame = currentRecord && a.record.provider === currentRecord.provider ? 0 : 1;
      const bSame = currentRecord && b.record.provider === currentRecord.provider ? 0 : 1;
      return aSame - bSame;
    });

    recommendedCandidate = eligibleCheaper[0] ?? null;
    if (recommendedCandidate) {
      recommendedCandidate.row.suitability = 'recommended';
      recommendedCandidate.row.suitabilityReason =
        `Lowest-cost verified ${recommendedCandidate.record.capabilityTier}-tier option meeting "${workload.qualityRequirement}" requirements for ${workload.taskType}.`;
    }
  } else if (currentRecord?.recommendedReplacementId) {
    // Unpriced retired model: still point out documented replacement for awareness.
    const replacement = findModelByIdentifier(currentRecord.recommendedReplacementId);
    if (replacement) {
      const match = candidates.find(
        (cand) => cand.record.modelIdentifier === replacement.modelIdentifier,
      );
      if (match) {
        match.row.suitability = 'recommended';
        match.row.suitabilityReason = `Official migration target for retired model "${currentRecord.modelIdentifier}".`;
      }
    }
  }

  // Find cheapest economy-tier model suitable for routing simple requests (even if not chosen as primary).
  const economyCandidates = candidates.filter(
    (cand) =>
      cand.record.capabilityTier === 'economy' &&
      cand.record.suitableTasks.includes(workload.taskType) &&
      (cand.record.contextWindowTokens === null ||
        workload.avgInputTokens <= cand.record.contextWindowTokens),
  );
  economyCandidates.sort((a, b) => {
    if (a.monthlyTotalCostPico !== b.monthlyTotalCostPico) {
      return a.monthlyTotalCostPico < b.monthlyTotalCostPico ? -1 : 1;
    }
    return 0;
  });
  const cheapestEconomyCandidate = economyCandidates[0] ?? null;

  // Build final sorted comparison rows: current first, recommended second, then by estimated monthly cost ascending.
  const rows = candidates
    .map((c) => c.row)
    .sort((a, b) => {
      const priority = (s: ModelSuitability): number => {
        if (s === 'current') return 0;
        if (s === 'recommended') return 1;
        if (s === 'suitable') return 2;
        if (s === 'upgrade_option') return 3;
        return 4;
      };
      const pa = priority(a.suitability);
      const pb = priority(b.suitability);
      if (pa !== pb) {
        return pa - pb;
      }
      return (a.estimatedMonthlyCostUsd ?? Number.MAX_SAFE_INTEGER) -
        (b.estimatedMonthlyCostUsd ?? Number.MAX_SAFE_INTEGER);
    });

  // If current model is deprecated/unavailable and therefore wasn't in activeModels, prepend it for clarity.
  if (
    currentRecord &&
    !rows.some(
      (r) =>
        r.provider === currentRecord.provider &&
        r.modelIdentifier === currentRecord.modelIdentifier,
    )
  ) {
    rows.unshift({
      provider: currentRecord.provider,
      modelIdentifier: currentRecord.modelIdentifier,
      displayName: currentRecord.displayName,
      capabilityTier: currentRecord.capabilityTier,
      inputPricePer1MUsd: currentRecord.inputPricePer1MUsd,
      outputPricePer1MUsd: currentRecord.outputPricePer1MUsd,
      cachedInputPricePer1MUsd: currentRecord.cachedInputPricePer1MUsd,
      batchDiscountPercent: currentRecord.batchDiscountPercent,
      estimatedMonthlyCostUsd:
        currentMonthlyCostPico !== null ? picoUsdToNumber(currentMonthlyCostPico, 6) : null,
      estimatedMonthlySavingsUsd: 0,
      savingsPercent: 0,
      suitability: 'current',
      suitabilityReason: currentRecord.statusNote ?? `Current model (${currentRecord.status}).`,
      tradeOffs: currentRecord.qualityNotes,
      pricingStatus: currentRecord.status,
      sourceUrl: currentRecord.sourceUrl,
      qualitySourceUrl: currentRecord.qualitySourceUrl,
      verifiedDate: currentRecord.verifiedDate,
    });
  }

  return {
    rows,
    recommendedCandidate,
    cheapestEconomyCandidate,
  };
}
