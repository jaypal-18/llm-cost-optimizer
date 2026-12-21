import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  applyBasisPoints,
  computePercentNumber,
  computeTokenCostPico,
  divRoundHalfUp,
  percentToBasisPoints,
  picoUsdToCentsNumber,
  picoUsdToNumber,
  usdToMicroUsd,
} from '../src/utils/moneyMath.js';
import {
  findModelPricing,
  getActiveVerifiedModels,
  getPricingCatalogue,
} from '../src/services/pricingService.js';
import {
  calculateWorkloadCost,
  calculateWorkloadsAggregate,
} from '../src/services/costCalculationService.js';
import {
  DEFAULT_ANALYSIS_OPTIONS,
  runFullCostAnalysis,
} from '../src/services/optimizationService.js';
import { validateWorkloadCollection } from '../src/schemas/workloadSchema.js';
import { validateAndNormalizeAiPayload } from '../src/services/aiWorkloadService.js';
import type { WorkloadEntry } from '../src/types/workload.js';

function makeWorkload(overrides: Partial<WorkloadEntry> = {}): WorkloadEntry {
  return {
    id: 'wl-1',
    name: 'Customer Support Chatbot',
    provider: 'OpenAI',
    modelIdentifier: 'gpt-4o',
    monthlyRequests: 100_000,
    avgInputTokens: 2_000,
    avgOutputTokens: 500,
    taskType: 'Chat',
    qualityRequirement: 'Balanced',
    repeatedPromptPrefixPercent: 40,
    batchEligiblePercent: 20,
    ...overrides,
  };
}

describe('moneyMath exact BigInt arithmetic', () => {
  it('avoids floating-point precision drift when adding decimals', () => {
    const a = usdToMicroUsd(0.1);
    const b = usdToMicroUsd(0.2);
    assert.equal(a + b, 300_000n);
    assert.equal(picoUsdToNumber((a + b) * 1_000_000n, 6), 0.3);
  });

  it('converts token counts and prices per 1M to exact picodollars', () => {
    // 200M tokens * $2.50 / 1M = $500.00
    const cost = computeTokenCostPico(200_000_000n, 2.5);
    assert.equal(picoUsdToNumber(cost, 6), 500);
    assert.equal(picoUsdToCentsNumber(cost), 500);

    // 1 token * $0.005 / 1M = 5000 pico-USD = $0.000000005
    const tiny = computeTokenCostPico(1n, 0.005);
    assert.equal(tiny, 5_000n);
  });

  it('rounds half-up and handles basis points accurately', () => {
    assert.equal(divRoundHalfUp(5n, 2n), 3n);
    assert.equal(divRoundHalfUp(4n, 2n), 2n);
    assert.equal(percentToBasisPoints(20), 2_000n);
    assert.equal(percentToBasisPoints(12.34), 1_234n);
    assert.equal(applyBasisPoints(1_000_000n, 2_000n), 200_000n);
    assert.equal(computePercentNumber(1n, 4n), 25);
    assert.equal(computePercentNumber(0n, 0n), 0);
  });

  it('rejects negative values and out-of-range percentages', () => {
    assert.throws(() => usdToMicroUsd(-1), RangeError);
    assert.throws(() => computeTokenCostPico(-10n, 1.0), RangeError);
    assert.throws(() => percentToBasisPoints(-0.1), RangeError);
    assert.throws(() => percentToBasisPoints(100.01), RangeError);
  });
});

describe('official pricing catalogue integrity', () => {
  it('ensures every verified model has complete official metadata and valid prices', () => {
    const verified = getActiveVerifiedModels();
    assert.ok(verified.length >= 10, 'Expected at least 10 active verified models');

    for (const model of verified) {
      assert.equal(model.currency, 'USD');
      assert.ok(model.sourceUrl.startsWith('https://'), `Invalid URL for ${model.modelIdentifier}`);
      assert.match(model.verifiedDate, /^\d{4}-\d{2}-\d{2}$/);
      assert.ok(model.inputPricePer1MUsd !== null && model.inputPricePer1MUsd >= 0);
      assert.ok(model.outputPricePer1MUsd !== null && model.outputPricePer1MUsd >= 0);
    }
  });

  it('resolves aliases case-insensitively and returns null for unknown models', () => {
    const mistral = findModelPricing('Mistral', 'MISTRAL-LARGE-LATEST');
    assert.equal(mistral?.modelIdentifier, 'mistral-large-4');

    const unknown = findModelPricing('OpenAI', 'non-existent-model-xyz');
    assert.equal(unknown, null);
  });

  it('marks retired and deprecated models accurately', () => {
    const catalogue = getPricingCatalogue();
    const gemini25Pro = catalogue.find((m) => m.modelIdentifier === 'gemini-2.5-pro');
    assert.equal(gemini25Pro?.status, 'deprecated');
    assert.equal(gemini25Pro?.recommendedReplacementId, 'gemini-3.8-flash');

    const claude35Haiku = findModelPricing('Anthropic', 'claude-3-5-haiku');
    assert.equal(claude35Haiku?.status, 'unavailable');
    assert.equal(claude35Haiku?.inputPricePer1MUsd, null);
  });
});

describe('deterministic cost calculation engine', () => {
  it('calculates single workload input, output, monthly, and annual costs exactly', () => {
    // 100,000 req * 2,000 in = 200M in tokens * $2.50/1M = $500
    // 100,000 req * 500 out = 50M out tokens * $10.00/1M = $500
    // Total = $1,000/mo, $12,000/yr
    const computed = calculateWorkloadCost(makeWorkload());
    assert.equal(computed.result.calculationStatus, 'calculated');
    assert.equal(computed.result.monthlyInputTokens, 200_000_000);
    assert.equal(computed.result.monthlyOutputTokens, 50_000_000);
    assert.equal(computed.result.monthlyInputCostUsd, 500);
    assert.equal(computed.result.monthlyOutputCostUsd, 500);
    assert.equal(computed.result.monthlyTotalCostUsd, 1_000);
    assert.equal(computed.result.annualTotalCostUsd, 12_000);
  });

  it('aggregates multiple workloads without intermediate rounding drift', () => {
    const w1 = makeWorkload({ id: 'w1', provider: 'OpenAI', modelIdentifier: 'gpt-4o' }); // $1,000
    const w2 = makeWorkload({
      id: 'w2',
      name: 'Ticket Classifier',
      provider: 'OpenAI',
      modelIdentifier: 'gpt-4o-mini',
      monthlyRequests: 500_000,
      avgInputTokens: 400, // 200M * $0.15/1M = $30
      avgOutputTokens: 100, // 50M * $0.60/1M = $30
      taskType: 'Classification',
    }); // $60

    const agg = calculateWorkloadsAggregate([w1, w2]);
    assert.equal(agg.calculatedCount, 2);
    assert.equal(agg.totalMonthlyCostPico, 1_060n * 1_000_000_000_000n);
    assert.equal(picoUsdToNumber(agg.totalAnnualCostPico, 2), 12_720);
  });

  it('handles zero requests and zero tokens safely', () => {
    const zeroReq = calculateWorkloadCost(makeWorkload({ monthlyRequests: 0 }));
    assert.equal(zeroReq.result.calculationStatus, 'calculated');
    assert.equal(zeroReq.result.monthlyTotalCostUsd, 0);
    assert.equal(zeroReq.result.annualTotalCostUsd, 0);

    const zeroTokens = calculateWorkloadCost(
      makeWorkload({ avgInputTokens: 0, avgOutputTokens: 0 }),
    );
    assert.equal(zeroTokens.result.calculationStatus, 'calculated');
    assert.equal(zeroTokens.result.monthlyTotalCostUsd, 0);
  });

  it('never substitutes prices for unknown or unavailable models', () => {
    const unknown = calculateWorkloadCost(
      makeWorkload({ provider: 'OpenAI', modelIdentifier: 'custom-unpriced-model' }),
    );
    assert.equal(unknown.result.calculationStatus, 'pricing_unavailable');
    assert.equal(unknown.result.monthlyTotalCostUsd, 0);
    assert.equal(unknown.result.pricingSourceUrl, undefined);

    const unavailable = calculateWorkloadCost(
      makeWorkload({ provider: 'Anthropic', modelIdentifier: 'claude-3-5-haiku-20241022' }),
    );
    assert.equal(unavailable.result.calculationStatus, 'pricing_unavailable');
    assert.ok(unavailable.result.pricingError?.includes('Retired'));
  });

  it('rejects negative token counts and invalid percentages directly', () => {
    const negTokens = calculateWorkloadCost(makeWorkload({ avgInputTokens: -50 }));
    assert.equal(negTokens.result.calculationStatus, 'invalid_input');

    const badPct = calculateWorkloadCost(makeWorkload({ batchEligiblePercent: 120 }));
    assert.equal(badPct.result.calculationStatus, 'invalid_input');
  });
});

describe('optimization engine and double-counting safety', () => {
  it('enforces sequential non-double-counted savings and mathematical invariants', () => {
    const workload = makeWorkload({
      taskType: 'Classification',
      qualityRequirement: 'Balanced',
      repeatedPromptPrefixPercent: 60,
      batchEligiblePercent: 50,
    });

    const result = runFullCostAnalysis([workload], {
      ...DEFAULT_ANALYSIS_OPTIONS,
      enableModelDowngrade: true,
      enablePromptCaching: true,
      cacheHitRateAssumptionPercent: 70,
      enableBatchProcessing: true,
      enableIntelligentRouting: true,
      routingSimpleTrafficPercent: 30,
      enableCommittedCapacityDiscount: true,
      committedCapacityDiscountPercent: 20,
    });

    const opt = result.optimizations[0]!;
    assert.ok(opt.optimizedMonthlyCostUsd >= 0);
    assert.ok(opt.estimatedMonthlySavingsUsd >= 0);
    assert.ok(opt.estimatedMonthlySavingsUsd <= opt.baselineMonthlyCostUsd);
    assert.equal(
      Number((opt.optimizedMonthlyCostUsd + opt.estimatedMonthlySavingsUsd).toFixed(4)),
      Number(opt.baselineMonthlyCostUsd.toFixed(4)),
    );

    const sumStepSavings = opt.strategies.reduce((acc, s) => acc + s.estimatedSavingsUsd, 0);
    assert.ok(
      Math.abs(sumStepSavings - opt.estimatedMonthlySavingsUsd) < 0.0001,
      `Step sum ${sumStepSavings} must equal total savings ${opt.estimatedMonthlySavingsUsd}`,
    );

    const meterline = opt.strategies.find((s) => s.key === 'committed_capacity_discount')!;
    assert.equal(meterline.isAssignmentAssumption, true);
    assert.equal(meterline.eligibility, 'conditional');
  });

  it('respects quality tier constraints during model comparison', () => {
    const flagship = makeWorkload({
      qualityRequirement: 'Highest quality',
      taskType: 'Chat',
    });

    const analysis = runFullCostAnalysis([flagship]);
    const opt = analysis.optimizations[0]!;
    const recommended = opt.modelComparisons.find((r) => r.suitability === 'recommended');

    if (recommended) {
      assert.equal(
        recommended.capabilityTier,
        'flagship',
        'Highest quality workload must never be recommended a lower capability tier',
      );
    }

    const economyRow = opt.modelComparisons.find((r) => r.modelIdentifier === 'gpt-4o-mini');
    assert.equal(economyRow?.suitability, 'downgrade_risk');
  });

  it('flags Chat batch processing as conditional and handles Groq non-stacking', () => {
    const chatBatch = makeWorkload({
      taskType: 'Chat',
      batchEligiblePercent: 25,
    });
    const chatAnalysis = runFullCostAnalysis([chatBatch]);
    const chatBatchStep = chatAnalysis.optimizations[0]!.strategies.find(
      (s) => s.key === 'batch_processing',
    )!;
    assert.equal(chatBatchStep.eligibility, 'conditional');
    assert.ok(
      chatAnalysis.optimizations[0]!.warnings.some((w) => w.includes('real-time')),
    );

    const groqWorkload = makeWorkload({
      provider: 'Groq',
      modelIdentifier: 'llama-3.3-70b-versatile',
      taskType: 'Classification',
      qualityRequirement: 'Balanced',
      repeatedPromptPrefixPercent: 80,
      batchEligiblePercent: 100,
    });
    const groqAnalysis = runFullCostAnalysis([groqWorkload], {
      enableModelDowngrade: false,
      enablePromptCaching: true,
      cacheHitRateAssumptionPercent: 100,
      enableBatchProcessing: true,
      enableIntelligentRouting: false,
      enableCommittedCapacityDiscount: false,
    });
    const groqBatch = groqAnalysis.optimizations[0]!.strategies.find(
      (s) => s.key === 'batch_processing',
    )!;
    assert.ok(
      groqBatch.limitations.some((l) => l.includes('do NOT stack')),
      'Groq non-stacking rule must be documented in limitations',
    );
    // Input cost after 80% cache hit at 50% off = 0.6x base. Pure batch = 0.5x base.
    // Total post-cache + batch MUST equal pure batch (0.5x base), not 0.3x base!
    const baseline = groqAnalysis.optimizations[0]!.baselineMonthlyCostUsd;
    const optimized = groqAnalysis.optimizations[0]!.optimizedMonthlyCostUsd;
    assert.equal(Number(optimized.toFixed(4)), Number((baseline * 0.5).toFixed(4)));
  });

  it('defaults routing to 0% and Meterline discount to OFF', () => {
    const analysis = runFullCostAnalysis([makeWorkload()]);
    const routing = analysis.optimizations[0]!.strategies.find(
      (s) => s.key === 'intelligent_routing',
    )!;
    const meterline = analysis.optimizations[0]!.strategies.find(
      (s) => s.key === 'committed_capacity_discount',
    )!;

    assert.equal(routing.eligibility, 'assumption_required');
    assert.equal(routing.estimatedSavingsUsd, 0);
    assert.equal(meterline.eligibility, 'eligible_not_applied');
    assert.equal(meterline.estimatedSavingsUsd, 0);
    assert.equal(meterline.isAssignmentAssumption, true);
  });

  it('skips caching when unsupported or zero usage', () => {
    const unsupportedCache = makeWorkload({
      provider: 'Mistral',
      modelIdentifier: 'mistral-small-4',
      repeatedPromptPrefixPercent: 80,
    });
    const res1 = runFullCostAnalysis([unsupportedCache], { enableModelDowngrade: false });
    const cache1 = res1.optimizations[0]!.strategies.find((s) => s.key === 'prompt_caching')!;
    assert.equal(cache1.eligibility, 'not_eligible');
    assert.equal(cache1.estimatedSavingsUsd, 0);

    const zeroReq = makeWorkload({ monthlyRequests: 0, batchEligiblePercent: 50 });
    const res2 = runFullCostAnalysis([zeroReq]);
    const batch2 = res2.optimizations[0]!.strategies.find((s) => s.key === 'batch_processing')!;
    assert.equal(batch2.eligibility, 'not_eligible');
    assert.equal(batch2.estimatedSavingsUsd, 0);
  });
});

describe('input validation and AI extraction safety', () => {
  it('rejects negative numbers, invalid percentages, and unexpected fields', () => {
    const bad = validateWorkloadCollection([
      {
        id: 'bad-1',
        name: 'Bad Workload',
        provider: 'OpenAI',
        modelIdentifier: 'gpt-4o',
        monthlyRequests: '-5',
        avgInputTokens: '-10',
        avgOutputTokens: '100',
        taskType: 'Chat',
        qualityRequirement: 'Balanced',
        repeatedPromptPrefixPercent: '150',
        batchEligiblePercent: '0',
        optionalMonthlyBillUsd: '',
      },
    ]);
    assert.equal(bad.hasErrors, true);
    assert.ok(bad.errorsById['bad-1']?.monthlyRequests);
    assert.ok(bad.errorsById['bad-1']?.avgInputTokens);
    assert.ok(bad.errorsById['bad-1']?.repeatedPromptPrefixPercent);

    const extraKey = validateWorkloadCollection([
      {
        id: 'extra-1',
        unexpectedProp: 'evil',
      },
    ]);
    assert.equal(extraKey.hasErrors, true);
    assert.ok(extraKey.malformedError);
  });

  it('validates and normalizes AI extraction JSON strictly', () => {
    assert.throws(() => validateAndNormalizeAiPayload('not json'), /malformed JSON/i);

    const validPayload = JSON.stringify({
      extractedWorkload: {
        name: 'Support Bot',
        provider: 'OpenAI',
        modelIdentifier: null,
        monthlyRequests: 100000,
        avgInputTokens: 2000,
        avgOutputTokens: 500,
        taskType: 'Chat',
        qualityRequirement: null,
        repeatedPromptPrefixPercent: 40,
        batchEligiblePercent: null,
        optionalMonthlyBillUsd: null,
      },
      flaggedFields: [
        { field: 'monthlyRequests', reason: 'Approximate volume stated.' },
        { field: 'monthlyRequests', reason: 'Duplicate flag should be stripped.' },
        { field: 'modelIdentifier', reason: 'Null field flag should be stripped.' },
      ],
      summaryNotes: ['Model identifier not specified.'],
    });

    const normalized = validateAndNormalizeAiPayload(validPayload);
    assert.ok(normalized.missingFields.includes('modelIdentifier'));
    assert.ok(normalized.missingFields.includes('qualityRequirement'));
    assert.ok(normalized.missingFields.includes('batchEligiblePercent'));
    assert.equal(normalized.flaggedFields.length, 1);
    assert.equal(normalized.flaggedFields[0]?.field, 'monthlyRequests');
  });
});
