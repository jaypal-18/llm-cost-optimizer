# Automated Tests — `TESTS.md`

- **Test Runner:** Node.js built-in test runner (`node:test` + `node:assert/strict`) executed via `tsx`
- **Command:** `cd server && npm test`
- **Last Executed:** `2026-12-20`
- **Actual Result:** **26 passed, 0 failed, 0 skipped** (6 suites, ~2.07s)

All test results below reflect actual executed runs. Frontend automated UI/E2E tests (e.g., Playwright/Vitest) are `PENDING` and have not been added.

---

## Automated Test Suite Inventory (`server/tests/engine.test.ts` & `server/tests/api.test.ts`)

| # | Test Name | Inputs | Expected Behavior | Actual Result |
| ---: | --- | --- | --- | --- |
| 1 | `moneyMath`: floating-point precision | `usdToMicroUsd(0.1) + usdToMicroUsd(0.2)` | Exact `300_000n` micro-USD (`0.3`), zero drift | **PASS** |
| 2 | `moneyMath`: token-to-picodollar conversion | `200_000_000n` tokens @ `$2.50/1M`; `1n` token @ `$0.005/1M` | `$500.00` exact; `5_000n` pico-USD exact | **PASS** |
| 3 | `moneyMath`: half-up rounding & basis points | `divRoundHalfUp(5n, 2n)`, `percentToBasisPoints(12.34)`, `computePercentNumber(0n, 0n)` | `3n`, `1234n`, `0` (safe divide-by-zero) | **PASS** |
| 4 | `moneyMath`: reject invalid ranges | `-1` USD, `-10n` tokens, `-0.1%`, `100.01%` | Throws `RangeError` | **PASS** |
| 5 | `pricing`: verified catalogue integrity | All active verified catalogue entries | `USD`, `https://` URL, ISO date, non-null non-negative prices | **PASS** |
| 6 | `pricing`: alias resolution & unknown lookup | `MISTRAL-LARGE-LATEST`; `non-existent-model-xyz` | Resolves to `mistral-large-4`; unknown returns `null` | **PASS** |
| 7 | `pricing`: deprecated & unavailable flags | `gemini-2.5-pro`; `claude-3-5-haiku` | `deprecated` w/ `gemini-3.8-flash` replacement; `unavailable` w/ `null` rates | **PASS** |
| 8 | `cost`: single workload exact formula | `gpt-4o`, 100K req, 2K in, 500 out | 200M in (`$500`), 50M out (`$500`), `$1,000/mo`, `$12,000/yr` | **PASS** |
| 9 | `cost`: multi-workload aggregation | `gpt-4o` (`$1,000`) + `gpt-4o-mini` (`$60`) | Exact `$1,060/mo`, `$12,720/yr` | **PASS** |
| 10 | `cost`: zero requests & zero tokens | `monthlyRequests: 0`; `avgInputTokens: 0, avgOutputTokens: 0` | Status `calculated`, `$0.00` monthly & annual | **PASS** |
| 11 | `cost`: unknown / retired unavailable models | `custom-unpriced-model`; `claude-3-5-haiku-20241022` | Status `pricing_unavailable`, `$0`, no silent substitution, no bogus OpenAI URL | **PASS** |
| 12 | `cost`: reject negative tokens / bad percent | `avgInputTokens: -50`; `batchEligiblePercent: 120` | Status `invalid_input` | **PASS** |
| 13 | `opt`: sequential non-double-counted invariants | All 5 levers enabled (`routing: 30%`, `Meterline: 20%`) | `optimized >= 0`, `savings <= baseline`, `sum(steps) == totalSavings`, Meterline marked `isAssignmentAssumption: true` | **PASS** |
| 14 | `opt`: respect quality tier constraints | `Highest quality` Chat on `gpt-4o` | Never recommends economy/balanced tier; `gpt-4o-mini` marked `downgrade_risk` | **PASS** |
| 15 | `opt`: Chat batch warning & Groq non-stacking | `Chat` w/ 25% batch; Groq w/ 80% cache + 100% batch | Chat batch is `conditional` w/ real-time warning; Groq ends at `0.5x` base (not `0.3x`) | **PASS** |
| 16 | `opt`: safe defaults | Default options on `gpt-4o` | Routing is `assumption_required` (`$0`); Meterline is `eligible_not_applied` (`$0`) | **PASS** |
| 17 | `opt`: skip caching/batch on ineligible workloads | `mistral-small-4` w/ 80% prefix; `monthlyRequests: 0` w/ 50% batch | Both marked `not_eligible` with `$0` savings | **PASS** |
| 18 | `validation`: reject bad fields & extra keys | Negative requests/tokens, `150%`, unexpected property | `hasErrors: true`, field-level errors, malformed error on extra key | **PASS** |
| 19 | `ai`: strict JSON validation & flag cleanup | Invalid JSON string; valid JSON with duplicate & null-field flags | Rejects bad JSON; computes `missingFields`; strips duplicate & null flags | **PASS** |
| 20 | `api`: `GET /api/health` & security headers | HTTP GET | `200`, no `x-powered-by`, `nosniff`, `DENY`, status `ok` | **PASS** |
| 21 | `api`: `GET /api/pricing/catalogue` | HTTP GET | `200`, USD, verified date, `count === models.length` | **PASS** |
| 22 | `api`: `GET /api/ai/status` | HTTP GET | `200`, boolean `configured`, no `sk-` leaked | **PASS** |
| 23 | `api`: `POST /api/analysis/calculate` valid | 100K req `gpt-4o`, reference `$1100`, Meterline 20% | `200`, `isEstimate: true`, `$1,000` baseline, `$1,100` reference | **PASS** |
| 24 | `api`: `POST /api/analysis/calculate` invalid | Invalid name, model space, `-1` requests | `400`, `VALIDATION_ERROR`, no stack trace | **PASS** |
| 25 | `api`: oversized payload | 120 KB JSON body (> `100kb` limit) | `413 Payload Too Large` | **PASS** |
| 26 | `api`: malformed JSON, 404, CORS block | Broken JSON, `/api/does-not-exist`, evil `Origin` | `400`, `404`, `403` | **PASS** |

---

## Build & Static Analysis Results (`2026-12-20`)

- `cd server && npm run typecheck` (`tsc --noEmit`): **PASS** (0 errors)
- `cd server && npm run build` (`tsc`): **PASS** (0 errors)
- `cd client && npm run build` (`tsc -b && vite build`): **PASS** (0 errors; note Vite chunk-size warning for `dist/assets/index-*.js` at ~935 kB due to Recharts)
- `cd client && npm run lint` (`eslint .`): *(verified below in final build check)*
- **Live Browser E2E Walkthrough:** `PENDING` (manual browser verification recommended with both dev servers running, especially if testing AI parsing with a real `OPENAI_API_KEY`)
