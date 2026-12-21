import type {
  AnalysisOptions,
  FullAnalysisResult,
  ModelPricingRecord,
  OptimizationStrategyResult,
  StrategyKey,
  StrategyTotalsSummary,
  WorkloadOptimizationResult,
} from '../types/analysis.js';
import type { WorkloadEntry } from '../types/workload.js';
import {
  applyBasisPoints,
  BASIS_POINTS_FULL,
  computePercentNumber,
  computeTokenCostPico,
  divRoundHalfUp,
  percentToBasisPoints,
  picoUsdToNumber,
  usdToMicroUsd,
} from '../utils/moneyMath.js';
import {
  calculateWorkloadsAggregate,
  type ExactWorkloadCostComputation,
} from './costCalculationService.js';
import { buildModelComparison } from './modelComparisonService.js';
import { hasCalculableStandardPricing } from './pricingService.js';

export const DEFAULT_ANALYSIS_OPTIONS: AnalysisOptions = {
  enableModelDowngrade: true,
  enablePromptCaching: true,
  cacheHitRateAssumptionPercent: 70,
  enableBatchProcessing: true,
  enableIntelligentRouting: true,
  // Intentionally 0 by default: never invent routing traffic percentages.
  routingSimpleTrafficPercent: 0,
  // Disabled by default so headline provider estimate is not inflated by non-provider assumptions.
  enableCommittedCapacityDiscount: false,
  committedCapacityDiscountPercent: 20,
};

const STRATEGY_ORDER: ReadonlyArray<{
  key: StrategyKey;
  strategyName: string;
  stepOrder: number;
  isAssignmentAssumption: boolean;
}> = [
  {
    key: 'model_downgrade',
    strategyName: 'Model Right-Sizing / Alternative',
    stepOrder: 1,
    isAssignmentAssumption: false,
  },
  {
    key: 'prompt_caching',
    strategyName: 'Prompt Caching',
    stepOrder: 2,
    isAssignmentAssumption: false,
  },
  {
    key: 'batch_processing',
    strategyName: 'Batch Processing',
    stepOrder: 3,
    isAssignmentAssumption: false,
  },
  {
    key: 'intelligent_routing',
    strategyName: 'Intelligent Model Routing',
    stepOrder: 4,
    isAssignmentAssumption: false,
  },
  {
    key: 'committed_capacity_discount',
    strategyName: 'Meterline Committed Capacity Discount',
    stepOrder: 5,
    isAssignmentAssumption: true,
  },
];

function minBigInt(a: bigint, b: bigint): bigint {
  return a < b ? a : b;
}

function maxBigInt(a: bigint, b: bigint): bigint {
  return a > b ? a : b;
}

interface WorkloadOptimizationExact {
  result: WorkloadOptimizationResult;
  stepSavingsPico: Record<StrategyKey, bigint>;
  stepApplied: Record<StrategyKey, boolean>;
  optimizedMonthlyCostPico: bigint;
  savingsMonthlyPico: bigint;
}

function optimizeSingleWorkload(
  workload: WorkloadEntry,
  computed: ExactWorkloadCostComputation,
  options: AnalysisOptions,
): WorkloadOptimizationExact {
  const stepSavingsPico: Record<StrategyKey, bigint> = {
    model_downgrade: 0n,
    prompt_caching: 0n,
    batch_processing: 0n,
    intelligent_routing: 0n,
    committed_capacity_discount: 0n,
  };
  const stepApplied: Record<StrategyKey, boolean> = {
    model_downgrade: false,
    prompt_caching: false,
    batch_processing: false,
    intelligent_routing: false,
    committed_capacity_discount: false,
  };

  const warnings: string[] = [];

  if (computed.result.calculationStatus === 'invalid_input') {
    return {
      result: {
        workloadId: workload.id,
        workloadName: workload.name,
        calculationStatus: 'invalid_input',
        baselineMonthlyCostUsd: 0,
        optimizedMonthlyCostUsd: 0,
        estimatedMonthlySavingsUsd: 0,
        estimatedAnnualSavingsUsd: 0,
        savingsPercent: 0,
        activeModelAfterOptimization: {
          provider: workload.provider,
          modelIdentifier: workload.modelIdentifier,
          displayName: null,
          capabilityTier: null,
        },
        strategies: [],
        modelComparisons: [],
        warnings: [computed.result.pricingError ?? 'Invalid workload inputs prevented analysis.'],
      },
      stepSavingsPico,
      stepApplied,
      optimizedMonthlyCostPico: 0n,
      savingsMonthlyPico: 0n,
    };
  }

  const isCalculable =
    computed.result.calculationStatus === 'calculated' &&
    hasCalculableStandardPricing(computed.pricingRecord);

  const comparison = buildModelComparison({
    workload,
    currentRecord: computed.pricingRecord,
    monthlyInputTokensBigInt: computed.monthlyInputTokensBigInt,
    monthlyOutputTokensBigInt: computed.monthlyOutputTokensBigInt,
    currentMonthlyCostPico: isCalculable ? computed.monthlyTotalCostPico : null,
  });

  if (!isCalculable || !hasCalculableStandardPricing(computed.pricingRecord)) {
    warnings.push(
      computed.result.pricingError ??
        `Official pricing is unavailable for ${workload.provider}/${workload.modelIdentifier}. No cost or savings were calculated.`,
    );
    return {
      result: {
        workloadId: workload.id,
        workloadName: workload.name,
        calculationStatus: 'pricing_unavailable',
        baselineMonthlyCostUsd: 0,
        optimizedMonthlyCostUsd: 0,
        estimatedMonthlySavingsUsd: 0,
        estimatedAnnualSavingsUsd: 0,
        savingsPercent: 0,
        activeModelAfterOptimization: {
          provider: workload.provider,
          modelIdentifier: workload.modelIdentifier,
          displayName: computed.pricingRecord?.displayName ?? null,
          capabilityTier: computed.pricingRecord?.capabilityTier ?? null,
        },
        strategies: [],
        modelComparisons: comparison.rows,
        warnings,
      },
      stepSavingsPico,
      stepApplied,
      optimizedMonthlyCostPico: 0n,
      savingsMonthlyPico: 0n,
    };
  }

  if (computed.pricingRecord.status === 'deprecated') {
    warnings.push(
      computed.pricingRecord.statusNote ??
        `${computed.pricingRecord.displayName} is deprecated or retired. Active replacement models are listed in the comparison table.`,
    );
  }
  if (
    computed.pricingRecord.status === 'verified' &&
    computed.pricingRecord.statusNote
  ) {
    warnings.push(computed.pricingRecord.statusNote);
  }

  const baselineTotalCostPico = computed.monthlyTotalCostPico;
  let activeModel: ModelPricingRecord & {
    inputPricePer1MUsd: number;
    outputPricePer1MUsd: number;
  } = computed.pricingRecord;

  // Remaining un-optimized spend tracked separately for input and output (exact BigInt).
  let remainingInputCostPico = computed.monthlyInputCostPico;
  let remainingOutputCostPico = computed.monthlyOutputCostPico;
  let cachedInputTokensAfterStep2 = 0n;

  const strategies: OptimizationStrategyResult[] = [];

  // =========================================================================
  // STEP 1: Model Downgrade / Alternative Model
  // =========================================================================
  const step1EligibleCostPico = remainingInputCostPico + remainingOutputCostPico;
  const recommended = comparison.recommendedCandidate;

  if (!options.enableModelDowngrade) {
    strategies.push({
      key: 'model_downgrade',
      strategyName: 'Model Right-Sizing / Alternative',
      stepOrder: 1,
      eligibility: recommended ? 'eligible_not_applied' : 'not_eligible',
      originalEligibleCostUsd: picoUsdToNumber(step1EligibleCostPico, 6),
      estimatedSavingsUsd: 0,
      optimizedCostUsd: picoUsdToNumber(step1EligibleCostPico, 6),
      savingsPercentOfEligible: 0,
      assumptions: ['Model right-sizing disabled by user assumption toggle.'],
      explanation: recommended
        ? `A lower-cost ${recommended.record.capabilityTier}-tier alternative (${recommended.record.provider} / ${recommended.record.modelIdentifier}) is available, but model switching is turned off.`
        : 'Model right-sizing is turned off.',
      limitations: ['Enabling model switching requires prompt regression testing before production rollout.'],
    });
  } else if (recommended && recommended.monthlyTotalCostPico < step1EligibleCostPico) {
    const savingsPico = step1EligibleCostPico - recommended.monthlyTotalCostPico;
    remainingInputCostPico = recommended.monthlyInputCostPico;
    remainingOutputCostPico = recommended.monthlyOutputCostPico;
    activeModel = recommended.record;
    stepSavingsPico.model_downgrade = savingsPico;
    stepApplied.model_downgrade = true;

    const optimizedPico = remainingInputCostPico + remainingOutputCostPico;
    const isCrossProvider = recommended.record.provider !== workload.provider;

    strategies.push({
      key: 'model_downgrade',
      strategyName: 'Model Right-Sizing / Alternative',
      stepOrder: 1,
      eligibility: 'applied',
      originalEligibleCostUsd: picoUsdToNumber(step1EligibleCostPico, 6),
      estimatedSavingsUsd: picoUsdToNumber(savingsPico, 6),
      optimizedCostUsd: picoUsdToNumber(optimizedPico, 6),
      savingsPercentOfEligible: computePercentNumber(savingsPico, step1EligibleCostPico),
      assumptions: [
        `Matches "${workload.qualityRequirement}" quality requirement and "${workload.taskType}" task type using documented capability tiers.`,
        `Assumes identical token volume (${workload.monthlyRequests.toLocaleString('en-US')} requests/month).`,
        isCrossProvider
          ? `Includes cross-provider migration from ${workload.provider} to ${recommended.record.provider}.`
          : `Stays within ${recommended.record.provider}.`,
      ],
      explanation: `Switching from ${computed.pricingRecord.displayName} (${computed.pricingRecord.modelIdentifier}) to ${recommended.record.displayName} (${recommended.record.modelIdentifier}) reduces base token spend while respecting your "${workload.qualityRequirement}" tier. Subsequent caching and batch steps are calculated against the new model's rates to prevent double-counting.`,
      limitations: [
        'Capability tiers are qualitative groupings from official documentation, not guaranteed task-accuracy benchmarks.',
        'Run automated evaluation tests on representative prompts before switching production traffic.',
        ...(isCrossProvider
          ? ['Cross-provider changes require security, latency, tokenizer-count, and data-residency verification.']
          : []),
      ],
      recommendedModelIdentifier: recommended.record.modelIdentifier,
      recommendedProvider: recommended.record.provider,
    });
  } else {
    strategies.push({
      key: 'model_downgrade',
      strategyName: 'Model Right-Sizing / Alternative',
      stepOrder: 1,
      eligibility: 'not_eligible',
      originalEligibleCostUsd: picoUsdToNumber(step1EligibleCostPico, 6),
      estimatedSavingsUsd: 0,
      optimizedCostUsd: picoUsdToNumber(step1EligibleCostPico, 6),
      savingsPercentOfEligible: 0,
      assumptions: [
        `Evaluated active verified models compatible with "${workload.qualityRequirement}" and "${workload.taskType}".`,
      ],
      explanation: `No lower-cost verified model currently meets the "${workload.qualityRequirement}" capability tier for this workload.`,
      limitations: [
        'Downgrading below the requested quality tier may reduce accuracy and is not recommended automatically.',
      ],
    });
  }

  // =========================================================================
  // STEP 2: Prompt Caching (on remaining input cost of activeModel)
  // =========================================================================
  const step2EligibleCostPico = remainingInputCostPico;
  const cachedPrice = activeModel.cachedInputPricePer1MUsd;
  const cachingSupported =
    cachedPrice !== null && cachedPrice < activeModel.inputPricePer1MUsd;

  if (!options.enablePromptCaching) {
    strategies.push({
      key: 'prompt_caching',
      strategyName: 'Prompt Caching',
      stepOrder: 2,
      eligibility:
        cachingSupported && workload.repeatedPromptPrefixPercent > 0
          ? 'eligible_not_applied'
          : 'not_eligible',
      originalEligibleCostUsd: picoUsdToNumber(step2EligibleCostPico, 6),
      estimatedSavingsUsd: 0,
      optimizedCostUsd: picoUsdToNumber(step2EligibleCostPico, 6),
      savingsPercentOfEligible: 0,
      assumptions: ['Prompt caching disabled by user assumption toggle.'],
      explanation: cachingSupported
        ? `${activeModel.displayName} supports cached input pricing ($${cachedPrice}/1M vs $${activeModel.inputPricePer1MUsd}/1M), but caching is toggled off.`
        : `${activeModel.displayName} does not have a documented cached-input discount in this catalogue.`,
      limitations: ['Not every repeated prompt token hits cache due to TTL expiration and cold starts.'],
    });
  } else if (!cachingSupported) {
    strategies.push({
      key: 'prompt_caching',
      strategyName: 'Prompt Caching',
      stepOrder: 2,
      eligibility: 'not_eligible',
      originalEligibleCostUsd: picoUsdToNumber(step2EligibleCostPico, 6),
      estimatedSavingsUsd: 0,
      optimizedCostUsd: picoUsdToNumber(step2EligibleCostPico, 6),
      savingsPercentOfEligible: 0,
      assumptions: [`Checked official cached-input rate for ${activeModel.provider}/${activeModel.modelIdentifier}.`],
      explanation: `${activeModel.displayName} does not have an officially documented cached-input discount in the catalogue, so caching savings are not calculated.`,
      limitations: [activeModel.cachePricingNote ?? 'Caching savings are skipped whenever official rates are unavailable.'],
    });
  } else if (workload.repeatedPromptPrefixPercent <= 0 || computed.monthlyInputTokensBigInt === 0n) {
    strategies.push({
      key: 'prompt_caching',
      strategyName: 'Prompt Caching',
      stepOrder: 2,
      eligibility: 'not_eligible',
      originalEligibleCostUsd: picoUsdToNumber(step2EligibleCostPico, 6),
      estimatedSavingsUsd: 0,
      optimizedCostUsd: picoUsdToNumber(step2EligibleCostPico, 6),
      savingsPercentOfEligible: 0,
      assumptions: [`User reported ${workload.repeatedPromptPrefixPercent}% repeated prompt prefix.`],
      explanation: 'No repeated prompt-prefix tokens were reported, so prompt caching is not applicable to this workload.',
      limitations: ['Revisit this lever if system prompts, tool schemas, or shared context documents grow over time.'],
    });
  } else {
    const prefixBps = percentToBasisPoints(workload.repeatedPromptPrefixPercent);
    const hitRateBps = percentToBasisPoints(options.cacheHitRateAssumptionPercent);

    // effectiveCachedTokens = inputTokens * (prefixBps / 10000) * (hitRateBps / 10000)
    const effectiveBpsNumerator = prefixBps * hitRateBps;
    const effectiveDenominator = BASIS_POINTS_FULL * BASIS_POINTS_FULL;
    const cachedTokens = minBigInt(
      computed.monthlyInputTokensBigInt,
      divRoundHalfUp(computed.monthlyInputTokensBigInt * effectiveBpsNumerator, effectiveDenominator),
    );
    cachedInputTokensAfterStep2 = cachedTokens;

    const unitSavingsMicro =
      usdToMicroUsd(activeModel.inputPricePer1MUsd) - usdToMicroUsd(cachedPrice);
    const rawSavingsPico = cachedTokens * unitSavingsMicro;
    const savingsPico = minBigInt(remainingInputCostPico, maxBigInt(0n, rawSavingsPico));

    remainingInputCostPico -= savingsPico;
    stepSavingsPico.prompt_caching = savingsPico;
    stepApplied.prompt_caching = savingsPico > 0n;

    const effectivePercent = Number(
      ((workload.repeatedPromptPrefixPercent * options.cacheHitRateAssumptionPercent) / 100).toFixed(2),
    );

    strategies.push({
      key: 'prompt_caching',
      strategyName: 'Prompt Caching',
      stepOrder: 2,
      eligibility: 'applied',
      originalEligibleCostUsd: picoUsdToNumber(step2EligibleCostPico, 6),
      estimatedSavingsUsd: picoUsdToNumber(savingsPico, 6),
      optimizedCostUsd: picoUsdToNumber(remainingInputCostPico, 6),
      savingsPercentOfEligible: computePercentNumber(savingsPico, step2EligibleCostPico),
      assumptions: [
        `Active model: ${activeModel.displayName} ($${activeModel.inputPricePer1MUsd}/1M standard input vs $${cachedPrice}/1M cached input).`,
        `Repeated prompt prefix: ${workload.repeatedPromptPrefixPercent}% × assumed cache hit rate ${options.cacheHitRateAssumptionPercent}% = ${effectivePercent}% effective input tokens cached.`,
        'Applied to remaining input spend after Step 1 (model right-sizing).',
      ],
      explanation: `Caching eligible repeated prompt prefixes reduces input costs on ~${Number(cachedTokens).toLocaleString('en-US')} tokens/month. Not all repeated tokens are assumed cacheable due to cache TTL expiration, traffic dispersion, and cold starts.`,
      limitations: [
        activeModel.cachePricingNote ?? 'Cache write costs or minimum prefix-length thresholds may reduce realized savings.',
        'Actual cache hit rates depend on request concurrency and prefix stability.',
      ],
    });
  }

  // =========================================================================
  // STEP 3: Batch Processing (on remaining spend after Step 1 & Step 2)
  // =========================================================================
  const step3EligibleTotalPico = remainingInputCostPico + remainingOutputCostPico;
  const batchSupported =
    activeModel.batchInputPricePer1MUsd !== null &&
    activeModel.batchOutputPricePer1MUsd !== null;
  const isChatTask = workload.taskType === 'Chat';

  if (!options.enableBatchProcessing) {
    strategies.push({
      key: 'batch_processing',
      strategyName: 'Batch Processing',
      stepOrder: 3,
      eligibility:
        batchSupported && workload.batchEligiblePercent > 0 && !isChatTask
          ? 'eligible_not_applied'
          : 'not_eligible',
      originalEligibleCostUsd: picoUsdToNumber(step3EligibleTotalPico, 6),
      estimatedSavingsUsd: 0,
      optimizedCostUsd: picoUsdToNumber(step3EligibleTotalPico, 6),
      savingsPercentOfEligible: 0,
      assumptions: ['Batch processing disabled by user assumption toggle.'],
      explanation: 'Batch processing evaluation is turned off.',
      limitations: ['Batch APIs are asynchronous (typically 24h SLA) and unsuitable for real-time user responses.'],
    });
  } else if (!batchSupported) {
    strategies.push({
      key: 'batch_processing',
      strategyName: 'Batch Processing',
      stepOrder: 3,
      eligibility: 'not_eligible',
      originalEligibleCostUsd: picoUsdToNumber(step3EligibleTotalPico, 6),
      estimatedSavingsUsd: 0,
      optimizedCostUsd: picoUsdToNumber(step3EligibleTotalPico, 6),
      savingsPercentOfEligible: 0,
      assumptions: [`Checked official Batch API documentation for ${activeModel.provider}/${activeModel.modelIdentifier}.`],
      explanation: `${activeModel.displayName} does not have an officially documented Batch API discount in this catalogue, so batch savings are not calculated.`,
      limitations: [activeModel.statusNote ?? 'Batch savings require verified official batch pricing.'],
    });
  } else if (workload.batchEligiblePercent <= 0 || step3EligibleTotalPico === 0n) {
    strategies.push({
      key: 'batch_processing',
      strategyName: 'Batch Processing',
      stepOrder: 3,
      eligibility: 'not_eligible',
      originalEligibleCostUsd: picoUsdToNumber(step3EligibleTotalPico, 6),
      estimatedSavingsUsd: 0,
      optimizedCostUsd: picoUsdToNumber(step3EligibleTotalPico, 6),
      savingsPercentOfEligible: 0,
      assumptions: [
        step3EligibleTotalPico === 0n
          ? 'No remaining eligible spend (zero usage or zero cost after prior steps).'
          : 'User reported 0% batch-eligible traffic.',
      ],
      explanation:
        step3EligibleTotalPico === 0n
          ? 'There is no remaining eligible spend for batch processing to discount.'
          : isChatTask
            ? 'Real-time customer chat requires immediate responses and is not recommended for asynchronous batch processing.'
            : 'No asynchronous batch-eligible traffic was reported for this workload.',
      limitations: [
        'Good batch candidates include overnight ticket classification, bulk document summarization, and large-scale data extraction.',
      ],
    });
  } else {
    const batchBps = percentToBasisPoints(workload.batchEligiblePercent);
    const batchInPrice = activeModel.batchInputPricePer1MUsd!;
    const batchOutPrice = activeModel.batchOutputPricePer1MUsd!;

    let batchInputSavingsPico = 0n;
    let batchOutputSavingsPico = 0n;

    if (activeModel.batchStacksWithCaching) {
      // Official stacking (e.g. OpenAI / Anthropic / Google / Mistral):
      // Compute effective discount ratio on remaining input & output spend.
      const inputDiscountRatioNum =
        usdToMicroUsd(activeModel.inputPricePer1MUsd) - usdToMicroUsd(batchInPrice);
      const inputBaseMicro = usdToMicroUsd(activeModel.inputPricePer1MUsd);
      if (inputBaseMicro > 0n && inputDiscountRatioNum > 0n) {
        const eligibleInputCostPico = applyBasisPoints(remainingInputCostPico, batchBps);
        batchInputSavingsPico = divRoundHalfUp(
          eligibleInputCostPico * inputDiscountRatioNum,
          inputBaseMicro,
        );
      }

      const outputDiscountRatioNum =
        usdToMicroUsd(activeModel.outputPricePer1MUsd) - usdToMicroUsd(batchOutPrice);
      const outputBaseMicro = usdToMicroUsd(activeModel.outputPricePer1MUsd);
      if (outputBaseMicro > 0n && outputDiscountRatioNum > 0n) {
        const eligibleOutputCostPico = applyBasisPoints(remainingOutputCostPico, batchBps);
        batchOutputSavingsPico = divRoundHalfUp(
          eligibleOutputCostPico * outputDiscountRatioNum,
          outputBaseMicro,
        );
      }
    } else {
      // Non-stacking providers (e.g. Groq explicitly documents caching + batch do NOT stack):
      // Compare current post-caching cost on the batch slice vs pure batch rate for ALL tokens in that slice.
      const batchInputTokens = divRoundHalfUp(
        computed.monthlyInputTokensBigInt * batchBps,
        BASIS_POINTS_FULL,
      );
      const batchOutputTokens = divRoundHalfUp(
        computed.monthlyOutputTokensBigInt * batchBps,
        BASIS_POINTS_FULL,
      );

      const currentSliceInputCostPico = applyBasisPoints(remainingInputCostPico, batchBps);
      const pureBatchSliceInputCostPico = computeTokenCostPico(batchInputTokens, batchInPrice);
      if (currentSliceInputCostPico > pureBatchSliceInputCostPico) {
        batchInputSavingsPico = currentSliceInputCostPico - pureBatchSliceInputCostPico;
      }

      const currentSliceOutputCostPico = applyBasisPoints(remainingOutputCostPico, batchBps);
      const pureBatchSliceOutputCostPico = computeTokenCostPico(batchOutputTokens, batchOutPrice);
      if (currentSliceOutputCostPico > pureBatchSliceOutputCostPico) {
        batchOutputSavingsPico = currentSliceOutputCostPico - pureBatchSliceOutputCostPico;
      }
    }

    batchInputSavingsPico = minBigInt(remainingInputCostPico, maxBigInt(0n, batchInputSavingsPico));
    batchOutputSavingsPico = minBigInt(remainingOutputCostPico, maxBigInt(0n, batchOutputSavingsPico));

    const totalBatchSavingsPico = batchInputSavingsPico + batchOutputSavingsPico;
    remainingInputCostPico -= batchInputSavingsPico;
    remainingOutputCostPico -= batchOutputSavingsPico;

    stepSavingsPico.batch_processing = totalBatchSavingsPico;
    stepApplied.batch_processing = totalBatchSavingsPico > 0n;

    const remainingAfterBatchPico = remainingInputCostPico + remainingOutputCostPico;

    const chatWarning = isChatTask
      ? 'CAUTION: This workload is categorized as "Chat". Batch APIs must NOT be used for live customer conversations needing real-time responses; only offline sub-tasks (e.g., post-chat QA, transcript classification, or backfills) qualify.'
      : null;

    if (chatWarning) {
      warnings.push(chatWarning);
    }

    const nonStackingNote =
      !activeModel.batchStacksWithCaching && cachedInputTokensAfterStep2 > 0n
        ? `${activeModel.provider} documents that batch and prompt-caching discounts do NOT stack; batch savings were computed only for the incremental reduction over post-cache cost.`
        : null;

    strategies.push({
      key: 'batch_processing',
      strategyName: 'Batch Processing',
      stepOrder: 3,
      eligibility: isChatTask ? 'conditional' : 'applied',
      originalEligibleCostUsd: picoUsdToNumber(step3EligibleTotalPico, 6),
      estimatedSavingsUsd: picoUsdToNumber(totalBatchSavingsPico, 6),
      optimizedCostUsd: picoUsdToNumber(remainingAfterBatchPico, 6),
      savingsPercentOfEligible: computePercentNumber(totalBatchSavingsPico, step3EligibleTotalPico),
      assumptions: [
        `User reported ${workload.batchEligiblePercent}% batch-eligible traffic.`,
        `Official batch rates for ${activeModel.displayName}: $${batchInPrice}/1M in, $${batchOutPrice}/1M out (${activeModel.batchDiscountPercent ?? 50}% off standard).`,
        'Applied strictly to remaining spend after Step 1 (model switching) and Step 2 (prompt caching).',
      ],
      explanation: isChatTask
        ? `Estimated asynchronous savings on the ${workload.batchEligiblePercent}% portion you marked batch-eligible. Do not route real-time chat turns to batch endpoints.`
        : `Moving ${workload.batchEligiblePercent}% of requests to ${activeModel.provider}'s asynchronous Batch API lowers remaining eligible input and output costs.`,
      limitations: [
        ...(chatWarning ? [chatWarning] : []),
        ...(nonStackingNote ? [nonStackingNote] : []),
        'Batch API jobs execute asynchronously (commonly up to 24-hour completion window) and require queue/retry orchestration.',
        ...(activeModel.batchStacksWithCaching && cachedInputTokensAfterStep2 > 0n
          ? ['Cache hit rates inside asynchronous batches are best-effort and may be lower than synchronous traffic.']
          : []),
      ],
    });
  }

  // =========================================================================
  // STEP 4: Intelligent Model Routing (configurable assumption — NEVER invented)
  // =========================================================================
  const step4EligibleCostPico = remainingInputCostPico + remainingOutputCostPico;
  const routingPercent = options.routingSimpleTrafficPercent;
  const economyTarget = comparison.cheapestEconomyCandidate;

  const canRouteToCheaperEconomy =
    economyTarget !== null &&
    economyTarget.record.modelIdentifier !== activeModel.modelIdentifier &&
    economyTarget.monthlyTotalCostPico <
      computeTokenCostPico(computed.monthlyInputTokensBigInt, activeModel.inputPricePer1MUsd) +
        computeTokenCostPico(computed.monthlyOutputTokensBigInt, activeModel.outputPricePer1MUsd);

  if (!options.enableIntelligentRouting) {
    strategies.push({
      key: 'intelligent_routing',
      strategyName: 'Intelligent Model Routing',
      stepOrder: 4,
      eligibility: 'eligible_not_applied',
      originalEligibleCostUsd: picoUsdToNumber(step4EligibleCostPico, 6),
      estimatedSavingsUsd: 0,
      optimizedCostUsd: picoUsdToNumber(step4EligibleCostPico, 6),
      savingsPercentOfEligible: 0,
      assumptions: ['Intelligent routing disabled by user assumption toggle.'],
      explanation: 'Intelligent model routing is turned off.',
      limitations: ['Requires a lightweight classifier or rule-based router to separate simple vs complex prompts.'],
    });
  } else if (!canRouteToCheaperEconomy || !economyTarget) {
    strategies.push({
      key: 'intelligent_routing',
      strategyName: 'Intelligent Model Routing',
      stepOrder: 4,
      eligibility: 'not_eligible',
      originalEligibleCostUsd: picoUsdToNumber(step4EligibleCostPico, 6),
      estimatedSavingsUsd: 0,
      optimizedCostUsd: picoUsdToNumber(step4EligibleCostPico, 6),
      savingsPercentOfEligible: 0,
      assumptions: [`Active model after Step 1 is already ${activeModel.displayName} (${activeModel.capabilityTier} tier).`],
      explanation: 'No substantially cheaper economy-tier model is available relative to the current active model for request-level routing.',
      limitations: ['Already operating near the lowest-cost tier in the catalogue for this task type.'],
    });
  } else if (routingPercent <= 0) {
    strategies.push({
      key: 'intelligent_routing',
      strategyName: 'Intelligent Model Routing',
      stepOrder: 4,
      eligibility: 'assumption_required',
      originalEligibleCostUsd: picoUsdToNumber(step4EligibleCostPico, 6),
      estimatedSavingsUsd: 0,
      optimizedCostUsd: picoUsdToNumber(step4EligibleCostPico, 6),
      savingsPercentOfEligible: 0,
      assumptions: [
        'No routing traffic split was supplied (default 0% — traffic percentages are never invented).',
        `Potential economy routing target: ${economyTarget.record.displayName} (${economyTarget.record.provider}).`,
      ],
      explanation: `Intelligent routing could direct simple requests to ${economyTarget.record.displayName} while keeping complex requests on ${activeModel.displayName}. Configure the assumed "simple traffic %" slider in Assumptions to model a scenario.`,
      limitations: [
        'Routing estimates depend heavily on actual prompt complexity distribution and require classifier accuracy monitoring.',
      ],
      recommendedModelIdentifier: economyTarget.record.modelIdentifier,
      recommendedProvider: economyTarget.record.provider,
    });
  } else {
    const activeBaseTotalPico =
      computeTokenCostPico(computed.monthlyInputTokensBigInt, activeModel.inputPricePer1MUsd) +
      computeTokenCostPico(computed.monthlyOutputTokensBigInt, activeModel.outputPricePer1MUsd);

    const economyTotalPico = economyTarget.monthlyTotalCostPico;
    const costRatioDiffPico = activeBaseTotalPico - economyTotalPico;

    const routingBps = percentToBasisPoints(routingPercent);
    const eligibleSliceCostPico = applyBasisPoints(step4EligibleCostPico, routingBps);
    const rawSavingsPico =
      activeBaseTotalPico > 0n && costRatioDiffPico > 0n
        ? divRoundHalfUp(eligibleSliceCostPico * costRatioDiffPico, activeBaseTotalPico)
        : 0n;

    const savingsPico = minBigInt(step4EligibleCostPico, maxBigInt(0n, rawSavingsPico));

    // Scale remaining input and output proportionally so invariant holds
    if (step4EligibleCostPico > 0n && savingsPico > 0n) {
      const inputSavingsShare = divRoundHalfUp(
        savingsPico * remainingInputCostPico,
        step4EligibleCostPico,
      );
      const outputSavingsShare = savingsPico - inputSavingsShare;
      remainingInputCostPico = maxBigInt(0n, remainingInputCostPico - inputSavingsShare);
      remainingOutputCostPico = maxBigInt(0n, remainingOutputCostPico - outputSavingsShare);
    }

    stepSavingsPico.intelligent_routing = savingsPico;
    stepApplied.intelligent_routing = savingsPico > 0n;

    const optimizedPico = remainingInputCostPico + remainingOutputCostPico;

    strategies.push({
      key: 'intelligent_routing',
      strategyName: 'Intelligent Model Routing',
      stepOrder: 4,
      eligibility: 'conditional',
      originalEligibleCostUsd: picoUsdToNumber(step4EligibleCostPico, 6),
      estimatedSavingsUsd: picoUsdToNumber(savingsPico, 6),
      optimizedCostUsd: picoUsdToNumber(optimizedPico, 6),
      savingsPercentOfEligible: computePercentNumber(savingsPico, step4EligibleCostPico),
      assumptions: [
        `ASSUMPTION: ${routingPercent}% of remaining requests classified as simple and routed to ${economyTarget.record.displayName} (${economyTarget.record.provider}).`,
        `Remaining ${Number((100 - routingPercent).toFixed(2))}% stays on ${activeModel.displayName}.`,
        'Proportional discount applied to remaining spend after Steps 1–3 to prevent double-counting.',
      ],
      explanation: `Scenario estimate modeling ${routingPercent}% simple traffic routed to ${economyTarget.record.displayName}. This is a user-configured scenario assumption, not a guaranteed saving.`,
      limitations: [
        'Router misclassification can degrade response quality or require expensive retries/fallbacks.',
        'Does not include negligible router/classifier latency or hosting overhead.',
        ...(workload.qualityRequirement === 'Highest quality'
          ? ['Extra caution: this workload is marked "Highest quality"; enforce strict confidence thresholds and evaluation checks.']
          : []),
      ],
      recommendedModelIdentifier: economyTarget.record.modelIdentifier,
      recommendedProvider: economyTarget.record.provider,
    });
  }

  // =========================================================================
  // STEP 5: Committed Capacity Discount (Meterline 20% Assignment Assumption)
  // =========================================================================
  const step5EligibleCostPico = remainingInputCostPico + remainingOutputCostPico;
  const discountPercent = options.committedCapacityDiscountPercent;

  if (!options.enableCommittedCapacityDiscount || discountPercent <= 0) {
    strategies.push({
      key: 'committed_capacity_discount',
      strategyName: 'Meterline Committed Capacity Discount',
      stepOrder: 5,
      eligibility: step5EligibleCostPico === 0n ? 'not_eligible' : 'eligible_not_applied',
      originalEligibleCostUsd: picoUsdToNumber(step5EligibleCostPico, 6),
      estimatedSavingsUsd: 0,
      optimizedCostUsd: picoUsdToNumber(step5EligibleCostPico, 6),
      savingsPercentOfEligible: 0,
      isAssignmentAssumption: true,
      assumptions: [
        `Assignment assumption (fixed ${discountPercent}% Meterline committed-capacity discount) is currently turned OFF.`,
      ],
      explanation:
        'Committed-capacity discounting is disabled so headline estimates reflect only documented provider pricing levers. Enable the Meterline assumption toggle in the assumptions panel to model it.',
      limitations: [
        'This 20% Meterline discount is an assignment assumption, NOT an official standard discount offered by every LLM provider.',
      ],
    });
  } else {
    const discountBps = percentToBasisPoints(discountPercent);
    const savingsPico = minBigInt(
      step5EligibleCostPico,
      applyBasisPoints(step5EligibleCostPico, discountBps),
    );

    const inputSavingsShare =
      step5EligibleCostPico > 0n
        ? divRoundHalfUp(savingsPico * remainingInputCostPico, step5EligibleCostPico)
        : 0n;
    const outputSavingsShare = savingsPico - inputSavingsShare;

    remainingInputCostPico = maxBigInt(0n, remainingInputCostPico - inputSavingsShare);
    remainingOutputCostPico = maxBigInt(0n, remainingOutputCostPico - outputSavingsShare);

    stepSavingsPico.committed_capacity_discount = savingsPico;
    stepApplied.committed_capacity_discount = savingsPico > 0n;

    const optimizedPico = remainingInputCostPico + remainingOutputCostPico;

    strategies.push({
      key: 'committed_capacity_discount',
      strategyName: 'Meterline Committed Capacity Discount',
      stepOrder: 5,
      eligibility: step5EligibleCostPico === 0n ? 'not_eligible' : 'conditional',
      originalEligibleCostUsd: picoUsdToNumber(step5EligibleCostPico, 6),
      estimatedSavingsUsd: picoUsdToNumber(savingsPico, 6),
      optimizedCostUsd: picoUsdToNumber(optimizedPico, 6),
      savingsPercentOfEligible: computePercentNumber(savingsPico, step5EligibleCostPico),
      isAssignmentAssumption: true,
      assumptions: [
        `ASSIGNMENT ASSUMPTION: Configurable ${discountPercent}% Meterline committed-capacity discount.`,
        'Applied strictly to the remaining eligible monthly spend after Steps 1–4.',
      ],
      explanation: `Applies the assignment-defined ${discountPercent}% Meterline committed-capacity assumption to remaining spend. This is NOT presented as a universal official provider discount.`,
      limitations: [
        'Real committed-use/enterprise discounts vary by vendor, annual volume commitment, and contract terms.',
        'Do not treat this percentage as guaranteed unless covered by a signed provider agreement.',
      ],
    });
  }

  const finalOptimizedCostPico = remainingInputCostPico + remainingOutputCostPico;
  const totalSavingsMonthlyPico = baselineTotalCostPico - finalOptimizedCostPico;
  const totalSavingsAnnualPico = totalSavingsMonthlyPico * 12n;

  return {
    result: {
      workloadId: workload.id,
      workloadName: workload.name,
      calculationStatus: 'calculated',
      baselineMonthlyCostUsd: picoUsdToNumber(baselineTotalCostPico, 6),
      optimizedMonthlyCostUsd: picoUsdToNumber(finalOptimizedCostPico, 6),
      estimatedMonthlySavingsUsd: picoUsdToNumber(totalSavingsMonthlyPico, 6),
      estimatedAnnualSavingsUsd: picoUsdToNumber(totalSavingsAnnualPico, 6),
      savingsPercent: computePercentNumber(totalSavingsMonthlyPico, baselineTotalCostPico),
      activeModelAfterOptimization: {
        provider: activeModel.provider,
        modelIdentifier: activeModel.modelIdentifier,
        displayName: activeModel.displayName,
        capabilityTier: activeModel.capabilityTier,
      },
      strategies,
      modelComparisons: comparison.rows,
      warnings,
    },
    stepSavingsPico,
    stepApplied,
    optimizedMonthlyCostPico: finalOptimizedCostPico,
    savingsMonthlyPico: totalSavingsMonthlyPico,
  };
}

/**
 * Full deterministic analysis pipeline:
 * 1. Calculate baseline token volumes & costs per workload using official pricing.
 * 2. Evaluate sequential, non-double-counted optimization strategies.
 * 3. Aggregate exact BigInt totals across all calculable workloads.
 */
export function runFullCostAnalysis(
  workloads: readonly WorkloadEntry[],
  partialOptions?: Partial<AnalysisOptions>,
): FullAnalysisResult {
  const options: AnalysisOptions = {
    ...DEFAULT_ANALYSIS_OPTIONS,
    ...partialOptions,
  };

  const aggregate = calculateWorkloadsAggregate(workloads);
  const optimizations: WorkloadOptimizationResult[] = [];
  const unpricedWorkloads: FullAnalysisResult['unpricedWorkloads'] = [];

  const aggregateStepSavingsPico: Record<StrategyKey, bigint> = {
    model_downgrade: 0n,
    prompt_caching: 0n,
    batch_processing: 0n,
    intelligent_routing: 0n,
    committed_capacity_discount: 0n,
  };
  const aggregateStepCounts: Record<StrategyKey, number> = {
    model_downgrade: 0,
    prompt_caching: 0,
    batch_processing: 0,
    intelligent_routing: 0,
    committed_capacity_discount: 0,
  };

  let totalOptimizedMonthlyPico = 0n;
  let totalSavingsMonthlyPico = 0n;

  for (let i = 0; i < workloads.length; i += 1) {
    const workload = workloads[i];
    const computed = aggregate.workloads[i];
    if (!workload || !computed) {
      continue;
    }

    if (computed.result.calculationStatus === 'pricing_unavailable') {
      unpricedWorkloads.push({
        workloadId: workload.id,
        name: workload.name,
        provider: workload.provider,
        modelIdentifier: workload.modelIdentifier,
        reason: computed.result.pricingError ?? 'Official pricing unavailable.',
      });
    }

    const optimized = optimizeSingleWorkload(workload, computed, options);
    optimizations.push(optimized.result);

    if (computed.result.calculationStatus === 'calculated') {
      totalOptimizedMonthlyPico += optimized.optimizedMonthlyCostPico;
      totalSavingsMonthlyPico += optimized.savingsMonthlyPico;

      for (const meta of STRATEGY_ORDER) {
        aggregateStepSavingsPico[meta.key] += optimized.stepSavingsPico[meta.key];
        if (optimized.stepApplied[meta.key]) {
          aggregateStepCounts[meta.key] += 1;
        }
      }
    }
  }

  const strategyTotals: StrategyTotalsSummary[] = STRATEGY_ORDER.map((meta) => ({
    key: meta.key,
    strategyName: meta.strategyName,
    stepOrder: meta.stepOrder,
    estimatedMonthlySavingsUsd: picoUsdToNumber(aggregateStepSavingsPico[meta.key], 6),
    appliedWorkloadCount: aggregateStepCounts[meta.key],
    isAssignmentAssumption: meta.isAssignmentAssumption,
  }));

  return {
    pricingVersion: aggregate.pricingVersion,
    pricingVerifiedDate: aggregate.pricingVerifiedDate,
    generatedAt: new Date().toISOString(),
    isEstimate: true,
    disclaimer:
      'All costs and savings shown are potential estimates calculated deterministically from user-provided usage statistics, official published provider pricing verified on ' +
      aggregate.pricingVerifiedDate +
      ', and the stated optimization assumptions. They do not represent actual billed spend or guaranteed savings.',
    optionsUsed: options,
    summary: {
      totalWorkloads: workloads.length,
      calculatedWorkloads: aggregate.calculatedCount,
      unavailablePricingWorkloads: aggregate.unavailablePricingCount,
      invalidWorkloads: aggregate.invalidCount,
      deprecatedModelWorkloads: aggregate.deprecatedCount,
      currentMonthlyCostUsd: picoUsdToNumber(aggregate.totalMonthlyCostPico, 6),
      potentialOptimizedMonthlyCostUsd: picoUsdToNumber(totalOptimizedMonthlyPico, 6),
      estimatedMonthlySavingsUsd: picoUsdToNumber(totalSavingsMonthlyPico, 6),
      estimatedAnnualSavingsUsd: picoUsdToNumber(totalSavingsMonthlyPico * 12n, 6),
      savingsPercent: computePercentNumber(totalSavingsMonthlyPico, aggregate.totalMonthlyCostPico),
      totalMonthlyRequests: Number(aggregate.totalMonthlyRequests),
      totalMonthlyInputTokens: Number(aggregate.totalMonthlyInputTokens),
      totalMonthlyOutputTokens: Number(aggregate.totalMonthlyOutputTokens),
      reportedReferenceBillTotalUsd:
        aggregate.reportedReferenceBillWorkloadCount > 0
          ? picoUsdToNumber(aggregate.reportedReferenceBillTotalPico, 2)
          : null,
      reportedReferenceBillWorkloadCount: aggregate.reportedReferenceBillWorkloadCount,
      strategyTotals,
    },
    workloads: aggregate.workloads.map((w) => w.result),
    optimizations,
    unpricedWorkloads,
  };
}
