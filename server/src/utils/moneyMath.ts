/**
 * Exact integer-scaled financial math helpers using BigInt to eliminate
 * IEEE 754 floating-point precision drift during intermediate calculations.
 *
 * Units:
 * - Token counts: exact BigInt integers
 * - Prices per 1M tokens: stored as micro-USD (1 USD = 1_000_000 micro-USD)
 * - Intermediate costs: picodollars (1 USD = 1_000_000_000_000 pico-USD)
 *   Because (tokens * microUsdPer1MTokens) / 1_000_000 tokens = micro-USD,
 *   keeping the un-divided product stores exact 10^-12 USD without rounding.
 * - Percentages: basis points scaled to 10_000 (100.00% = 10_000n)
 */

export const MICRO_USD_PER_USD = 1_000_000n;
export const TOKENS_PER_MILLION = 1_000_000n;
export const PICO_USD_PER_USD = MICRO_USD_PER_USD * TOKENS_PER_MILLION; // 10^12
export const BASIS_POINTS_FULL = 10_000n; // 100.00% = 10,000 bps

/**
 * Convert a decimal USD price (e.g. 2.5, 0.003, 0.075) to exact integer micro-USD.
 * Parses the decimal string representation to avoid binary float artifacts.
 */
export function usdToMicroUsd(amount: number): bigint {
  if (!Number.isFinite(amount) || amount < 0) {
    throw new RangeError(`Invalid non-negative USD amount: ${amount}`);
  }
  const fixed = amount.toFixed(6);
  const parts = fixed.split('.');
  const wholePart = parts[0] ?? '0';
  const fracPart = (parts[1] ?? '').padEnd(6, '0').slice(0, 6);
  return BigInt(wholePart) * MICRO_USD_PER_USD + BigInt(fracPart);
}

/**
 * Convert a USD amount directly to picodollars (10^-12 USD).
 */
export function usdToPicoUsd(amount: number): bigint {
  return usdToMicroUsd(amount) * TOKENS_PER_MILLION;
}

/**
 * Convert a percentage (0..100, up to 2 decimal places) to exact integer basis points (0..10000).
 */
export function percentToBasisPoints(percent: number): bigint {
  if (!Number.isFinite(percent) || percent < 0 || percent > 100) {
    throw new RangeError(`Invalid percentage (must be 0..100): ${percent}`);
  }
  const fixed = percent.toFixed(2);
  const parts = fixed.split('.');
  const wholePart = parts[0] ?? '0';
  const fracPart = (parts[1] ?? '').padEnd(2, '0').slice(0, 2);
  return BigInt(wholePart) * 100n + BigInt(fracPart);
}

/**
 * Integer division with half-up rounding for non-negative BigInt values.
 */
export function divRoundHalfUp(numerator: bigint, denominator: bigint): bigint {
  if (denominator <= 0n) {
    throw new RangeError('Denominator must be positive.');
  }
  if (numerator >= 0n) {
    return (numerator + denominator / 2n) / denominator;
  }
  const abs = -numerator;
  return -((abs + denominator / 2n) / denominator);
}

/**
 * Multiply a non-negative BigInt value by basis points (out of 10,000), rounding half-up.
 */
export function applyBasisPoints(value: bigint, basisPoints: bigint): bigint {
  if (basisPoints <= 0n || value <= 0n) {
    return 0n;
  }
  return divRoundHalfUp(value * basisPoints, BASIS_POINTS_FULL);
}

/**
 * Compute token cost in exact picodollars: tokens * microUsdPer1MTokens.
 */
export function computeTokenCostPico(tokens: bigint, pricePer1MUsd: number): bigint {
  if (tokens < 0n) {
    throw new RangeError('Token count cannot be negative.');
  }
  const priceMicro = usdToMicroUsd(pricePer1MUsd);
  return tokens * priceMicro;
}

/**
 * Convert picodollars (10^-12 USD) to a JS number rounded to the requested decimal places
 * ONLY at the serialization/display boundary.
 */
export function picoUsdToNumber(picoUsd: bigint, decimals = 6): number {
  const safeDecimals = Math.max(0, Math.min(12, Math.floor(decimals)));
  const divisor = 10n ** BigInt(12 - safeDecimals);
  const rounded = divRoundHalfUp(picoUsd, divisor);
  const factor = 10 ** safeDecimals;
  return Number(rounded) / factor;
}

/**
 * Convert picodollars to USD rounded to cents (2 decimal places) for display.
 */
export function picoUsdToCentsNumber(picoUsd: bigint): number {
  return picoUsdToNumber(picoUsd, 2);
}

/**
 * Compute percentage savings (part / whole * 100) rounded to 2 decimal places.
 */
export function computePercentNumber(part: bigint, whole: bigint): number {
  if (whole <= 0n || part <= 0n) {
    return 0;
  }
  // Scale by 10_000 for 2 decimal places (basis points)
  const bps = divRoundHalfUp(part * BASIS_POINTS_FULL, whole);
  return Number(bps) / 100;
}
