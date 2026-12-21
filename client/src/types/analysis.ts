import type { AIProvider, QualityRequirement, TaskType } from './workload';

export type PricingStatus = 'verified' | 'deprecated' | 'unavailable';
export type CapabilityTier = 'economy' | 'balanced' | 'flagship';

export interface ModelPricingRecord {
  provider: AIProvider;
  modelIdentifier: string;
  aliases?: readonly string[];
  displayName: string;
  inputPricePer1MUsd: number | null;
  outputPricePer1MUsd: number | null;
  cachedInputPricePer1MUsd: number | null;
  cachePricingNote?: string;
  batchInputPricePer1MUsd: number | null;
  batchOutputPricePer1MUsd: number | null;
  batchDiscountPercent: number | null;
  batchStacksWithCaching: boolean;
  currency: 'USD';
  sourceUrl: string;
  verifiedDate: string;
  status: PricingStatus;
  statusNote?: string;
  capabilityTier: CapabilityTier;
  suitableTasks: readonly TaskType[];
  contextWindowTokens: number | null;
  qualityNotes: string;
  qualitySourceUrl: string;
  recommendedReplacementId?: string;
}

export interface PricingCatalogueResponse {
  version: string;
  verifiedDate: string;
  currency: 'USD';
  unit: 'per_1m_tokens';
  count: number;
  models: ModelPricingRecord[];
}

export interface AnalysisOptions {
  enableModelDowngrade: boolean;
  enablePromptCaching: boolean;
  cacheHitRateAssumptionPercent: number;
  enableBatchProcessing: boolean;
  enableIntelligentRouting: boolean;
  routingSimpleTrafficPercent: number;
  enableCommittedCapacityDiscount: boolean;
  committedCapacityDiscountPercent: number;
}

export type CalculationStatus = 'calculated' | 'pricing_unavailable' | 'invalid_input';

export interface WorkloadCostResult {
  workloadId: string;
  name: string;
  provider: AIProvider;
  modelIdentifier: string;
  resolvedModelIdentifier: string | null;
  displayName: string | null;
  taskType: TaskType;
  qualityRequirement: QualityRequirement;
  monthlyRequests: number;
  avgInputTokens: number;
  avgOutputTokens: number;
  repeatedPromptPrefixPercent: number;
  batchEligiblePercent: number;
  optionalMonthlyBillUsd?: number;
  monthlyInputTokens: number;
  monthlyOutputTokens: number;
  calculationStatus: CalculationStatus;
  pricingStatus: PricingStatus;
  pricingError?: string;
  pricingSourceUrl?: string;
  pricingVerifiedDate?: string;
  pricingStatusNote?: string;
  inputPricePer1MUsd: number | null;
  outputPricePer1MUsd: number | null;
  cachedInputPricePer1MUsd: number | null;
  batchInputPricePer1MUsd: number | null;
  batchOutputPricePer1MUsd: number | null;
  monthlyInputCostUsd: number;
  monthlyOutputCostUsd: number;
  monthlyTotalCostUsd: number;
  annualTotalCostUsd: number;
}

export type StrategyKey =
  | 'model_downgrade'
  | 'prompt_caching'
  | 'batch_processing'
  | 'intelligent_routing'
  | 'committed_capacity_discount';

export type StrategyEligibility =
  | 'applied'
  | 'eligible_not_applied'
  | 'not_eligible'
  | 'not_applicable'
  | 'conditional'
  | 'assumption_required';

export interface OptimizationStrategyResult {
  key: StrategyKey;
  strategyName: string;
  stepOrder: number;
  eligibility: StrategyEligibility;
  originalEligibleCostUsd: number;
  estimatedSavingsUsd: number;
  optimizedCostUsd: number;
  savingsPercentOfEligible: number;
  assumptions: string[];
  explanation: string;
  limitations: string[];
  isAssignmentAssumption?: boolean;
  recommendedModelIdentifier?: string;
  recommendedProvider?: AIProvider;
}

export type ModelSuitability =
  | 'current'
  | 'recommended'
  | 'suitable'
  | 'upgrade_option'
  | 'downgrade_risk'
  | 'not_comparable';

export interface ModelComparisonRow {
  provider: AIProvider;
  modelIdentifier: string;
  displayName: string;
  capabilityTier: CapabilityTier;
  inputPricePer1MUsd: number | null;
  outputPricePer1MUsd: number | null;
  cachedInputPricePer1MUsd: number | null;
  batchDiscountPercent: number | null;
  estimatedMonthlyCostUsd: number | null;
  estimatedMonthlySavingsUsd: number | null;
  savingsPercent: number | null;
  suitability: ModelSuitability;
  suitabilityReason: string;
  tradeOffs: string;
  pricingStatus: PricingStatus;
  sourceUrl: string;
  qualitySourceUrl: string;
  verifiedDate: string;
}

export interface WorkloadOptimizationResult {
  workloadId: string;
  workloadName: string;
  calculationStatus: CalculationStatus;
  baselineMonthlyCostUsd: number;
  optimizedMonthlyCostUsd: number;
  estimatedMonthlySavingsUsd: number;
  estimatedAnnualSavingsUsd: number;
  savingsPercent: number;
  activeModelAfterOptimization: {
    provider: AIProvider;
    modelIdentifier: string;
    displayName: string | null;
    capabilityTier: CapabilityTier | null;
  };
  strategies: OptimizationStrategyResult[];
  modelComparisons: ModelComparisonRow[];
  warnings: string[];
}

export interface StrategyTotalsSummary {
  key: StrategyKey;
  strategyName: string;
  stepOrder: number;
  estimatedMonthlySavingsUsd: number;
  appliedWorkloadCount: number;
  isAssignmentAssumption: boolean;
}

export interface AnalysisSummary {
  totalWorkloads: number;
  calculatedWorkloads: number;
  unavailablePricingWorkloads: number;
  invalidWorkloads: number;
  deprecatedModelWorkloads: number;
  currentMonthlyCostUsd: number;
  potentialOptimizedMonthlyCostUsd: number;
  estimatedMonthlySavingsUsd: number;
  estimatedAnnualSavingsUsd: number;
  savingsPercent: number;
  totalMonthlyRequests: number;
  totalMonthlyInputTokens: number;
  totalMonthlyOutputTokens: number;
  reportedReferenceBillTotalUsd: number | null;
  reportedReferenceBillWorkloadCount: number;
  strategyTotals: StrategyTotalsSummary[];
}

export interface FullAnalysisResult {
  pricingVersion: string;
  pricingVerifiedDate: string;
  generatedAt: string;
  isEstimate: true;
  disclaimer: string;
  optionsUsed: AnalysisOptions;
  summary: AnalysisSummary;
  workloads: WorkloadCostResult[];
  optimizations: WorkloadOptimizationResult[];
  unpricedWorkloads: Array<{
    workloadId: string;
    name: string;
    provider: AIProvider;
    modelIdentifier: string;
    reason: string;
  }>;
}

export const DEFAULT_ANALYSIS_OPTIONS: AnalysisOptions = {
  enableModelDowngrade: true,
  enablePromptCaching: true,
  cacheHitRateAssumptionPercent: 70,
  enableBatchProcessing: true,
  enableIntelligentRouting: true,
  routingSimpleTrafficPercent: 0,
  enableCommittedCapacityDiscount: false,
  committedCapacityDiscountPercent: 20,
};
