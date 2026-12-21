# Product Metrics & Measurement Plan — `METRICS.md`

Because the MVP currently uses browser `sessionStorage` with no third-party analytics SDK, live telemetry is **`PENDING`**. The framework below defines the metrics, events, and formulas to instrument once privacy-friendly analytics (e.g., PostHog or Plausible) are added.

---

## Core Metrics

| Stage | Metric Name | Definition / Formula | Initial Target (Hypothesis) |
| --- | --- | --- | --- |
| **Activation** | Workload Analysis Completion Rate | `Unique sessions completing POST /api/analysis/calculate with >= 1 priced workload ÷ Unique sessions visiting /analyze` | ≥ 45% |
| **Intake Mode Split** | AI Intake Confirmation Rate | `AI drafts confirmed & added ÷ Successful POST /api/ai/parse calls` | ≥ 65% |
| **Multi-Workload Depth** | Workloads per Analysis | `Median workloads included per successful calculation` | ≥ 2.0 |
| **Engagement** | Assumption Adjustment Rate | `% of /results sessions clicking "Apply & Recalculate" with modified toggles/sliders` | ≥ 35% |
| **Conversion (Value Action)** | Export / Audit Action Rate | `% of /results sessions clicking "Export JSON" (or future CSV/PDF/Signup)` | ≥ 15% |
| **Future Monetization** | Free-to-Paid Conversion | `Paid team workspaces ÷ Activated workspaces (2+ workloads analyzed)` | 5%–10% |
| **Retention** | 30-Day Return Rate | `% of saved-account workspaces running another analysis within 30 days` | ≥ 25% |

---

## Product Quality & Trust Metrics

- **Unpriced Model Rate:** `% of submitted workloads returning pricing_unavailable`. High rates signal gaps to prioritize in `pricingCatalogue.ts`.
- **Deprecated Model Discovery Rate:** `% of analyses flagging at least one deprecated/retired model` (validates migration utility).
- **AI Parse Fallback / Error Rate:** `% of /api/ai/parse calls returning 4xx/5xx` (monitors schema drift, timeouts, or rate limits).
- **Reference Bill Variance:** When users optionally supply `optionalMonthlyBillUsd`, track anonymized percentage delta between published-rate estimates and reported spend to improve transparency notes (never storing raw bills alongside PII).

---

## Measurement Methodology

1. **Privacy First:** Log only non-PII event metadata (workload count, provider/model IDs, boolean toggle flags, HTTP status, latency). Never log raw natural-language descriptions, company names, or dollar bills tied to user identities.
2. **Backend + Frontend Instrumentation:**
   - Capture API health, latency, `pricing_unavailable` counts, and AI status codes via structured server logs.
   - Capture funnel events (`landing_cta_click`, `intake_started`, `ai_draft_confirmed`, `analysis_calculated`, `assumptions_recalculated`, `json_exported`) via lightweight client event emitters after adding user consent/notice where required.
3. **Weekly Review Cadence:** Inspect funnel drop-offs between `/analyze` validation errors and `/results` loads to prioritize UX friction fixes and keep `pricingCatalogue.ts` current.
