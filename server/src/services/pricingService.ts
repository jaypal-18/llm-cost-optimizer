import {
  PRICING_CATALOGUE,
  PRICING_CATALOGUE_VERSION,
  PRICING_VERIFIED_DATE,
} from '../data/pricingCatalogue.js';
import type { ModelPricingRecord } from '../types/analysis.js';
import type { AIProvider } from '../types/workload.js';

function normalizeModelId(modelIdentifier: string): string {
  return modelIdentifier.trim().toLowerCase();
}

export function getPricingCatalogue(): readonly ModelPricingRecord[] {
  return PRICING_CATALOGUE;
}

export function getPricingMetadata(): { version: string; verifiedDate: string } {
  return {
    version: PRICING_CATALOGUE_VERSION,
    verifiedDate: PRICING_VERIFIED_DATE,
  };
}

/**
 * Look up a pricing record by provider and model identifier (case-insensitive, supports aliases).
 * Returns null if no official record exists in the catalogue.
 */
export function findModelPricing(
  provider: AIProvider,
  modelIdentifier: string,
): ModelPricingRecord | null {
  const normalizedTarget = normalizeModelId(modelIdentifier);
  if (normalizedTarget.length === 0) {
    return null;
  }

  for (const record of PRICING_CATALOGUE) {
    if (record.provider !== provider) {
      continue;
    }

    if (normalizeModelId(record.modelIdentifier) === normalizedTarget) {
      return record;
    }

    if (record.aliases?.some((alias) => normalizeModelId(alias) === normalizedTarget)) {
      return record;
    }
  }

  return null;
}

/**
 * Look up a model record strictly by canonical model identifier across any provider.
 */
export function findModelByIdentifier(modelIdentifier: string): ModelPricingRecord | null {
  const normalizedTarget = normalizeModelId(modelIdentifier);
  for (const record of PRICING_CATALOGUE) {
    if (normalizeModelId(record.modelIdentifier) === normalizedTarget) {
      return record;
    }
  }
  return null;
}

/**
 * Return all active (verified, non-deprecated, calculable) pricing records.
 */
export function getActiveVerifiedModels(): ModelPricingRecord[] {
  return PRICING_CATALOGUE.filter(
    (record) =>
      record.status === 'verified' &&
      record.inputPricePer1MUsd !== null &&
      record.outputPricePer1MUsd !== null,
  );
}

/**
 * Return whether a pricing record contains usable standard input/output rates.
 */
export function hasCalculableStandardPricing(
  record: ModelPricingRecord | null,
): record is ModelPricingRecord & { inputPricePer1MUsd: number; outputPricePer1MUsd: number } {
  return (
    record !== null &&
    record.inputPricePer1MUsd !== null &&
    record.outputPricePer1MUsd !== null &&
    Number.isFinite(record.inputPricePer1MUsd) &&
    Number.isFinite(record.outputPricePer1MUsd) &&
    record.inputPricePer1MUsd >= 0 &&
    record.outputPricePer1MUsd >= 0
  );
}
