# Unit Economics (Hypothetical Model) — `UNIT_ECONOMICS.md`

> **Status:** All business-model figures below are **hypothetical planning assumptions**, not actual performance. The MVP is free, uses browser `sessionStorage` without a database or billing, and has **$0 revenue**, zero paying customers, and no completed customer interviews.

## Known Costs vs. Hypothetical Assumptions

**Observed today in this repository:**
- Core calculations, pricing lookups, and JSON export require no external API keys (`ARCHITECTURE.md`), so third-party per-calculation cost is **$0**.
- Optional AI intake calls Google Gemini (`gemini-3.5-flash-lite` in local `server/.env`), capped at 20 requests/minute per IP and 4,000 characters. Because `PRICING_SOURCES.md` does not list `gemini-3.5-flash-lite` rates, its per-parse cost is estimated below.
- Verified rates in `PRICING_SOURCES.md` (`2026-12-20`) anchor customer-savings math (e.g., `gpt-4o` at `$2.50/$10.00` per 1M input/output tokens; `gemini-3.8-flash` at `$0.75/$3.75` intro, rising to `$1.50/$7.50` on January 1, 2027).

**Hypothetical assumptions:** Subscription tiers, conversion, hosting, Stripe fees, CAC, churn, and break-even counts below are illustrative post-MVP scenarios.

## Customer Value Creation

Target customers are SaaS teams (10–250 employees) spending **$1,000–$50,000/month** on LLM APIs (`GTM.md`). Using verified `PRICING_SOURCES.md` rates, a support chatbot handling 100,000 requests/month (2,000 input / 500 output tokens = 200M input, 50M output) on `gpt-4o` costs:

`(200 × $2.50) + (50 × $10.00) = $1,000/month`

Identifying a **10% reduction** via sequential, non-double-counted levers (tier-appropriate right-sizing per `MODEL_TIERS.md`, prompt caching, or batch processing) saves an estimated **$100/month** (~2× a `$49/mo` plan). At `$5,000/month` spend, 10% saves **$500/month** (~10× the plan). All savings remain estimates requiring offline evaluation before switching production traffic.

## Revenue Model & Pricing Assumptions

Aligned with `METRICS.md` (5%–10% free-to-paid conversion hypothesis among activated workspaces analyzing 2+ workloads):

- **Free ($0/mo):** Current MVP — session-only analysis, official pricing catalogue, optimization breakdown, and JSON export.
- **Pro Team ($49/mo, hypothetical):** Saved workspaces, historical tracking, deprecation/rate-change alerts, CSV/PDF reports, and invoice comparison.
- **Agency ($149/mo, hypothetical):** Multi-client audit profiles and white-labeled exports (`GTM.md`).

Assuming a 90% Pro / 10% Agency mix yields a blended **ARPU of $59/mo** (`0.90 × $49 + 0.10 × $149`).

## Operating Costs & Gross Margin (100 Paid / 1,000 Active Workspaces)

| Cost Component | Monthly (USD) | Basis |
| --- | ---: | --- |
| Frontend & Express API hosting | $55 | $20 static SPA + $35 API container |
| Managed Postgres database | $25 | Post-MVP saved workspaces |
| AI intake API (Gemini) | $15 | ~3,000 parses × ~$0.005 est./parse |
| Domain, monitoring, email | $25 | Observability and alerts |
| Stripe fees (~2.9% + $0.30) | $201 | `100 × ($59 × 0.029 + $0.30)` |
| **Total Monthly Cost** | **$321** | **$3.21 per paid workspace** |

- **Gross Revenue:** `100 × $59 = $5,900/mo`
- **Gross Profit:** `$5,900 − $321 = $5,579/mo` (`$55.79`/paid workspace)
- **Gross Margin:** `$5,579 ÷ $5,900 ≈ 94.6%`

## CAC, LTV, and Break-Even (Hypothetical)

- **Blended CAC:** **$120/customer** via organic content, `Show HN`, pricing-reference SEO, and founder outreach (`GTM.md`). Paid ads could exceed **$400**.
- **Monthly Churn:** **5%/mo** (implied 20-month lifetime).
- **Gross-Margin LTV:** `$55.79 ÷ 0.05 ≈ $1,116`.
- **CAC Payback:** `$120 ÷ $55.79 ≈ 2.2 months`.
- **LTV : CAC:** `$1,116 ÷ $120 ≈ 9.3×` (excludes founder labor/R&D; higher churn or paid CAC reduces this sharply).
- **Break-Even:** Fixed infra (`$120/mo`, excl. Stripe) breaks even at **3 paid workspaces** (`ceil($120 ÷ $56.99)` where `$56.99 = $59 − $2.01`). Adding a hypothetical **$5,000/mo** lean operating/founder budget raises break-even to **90 paid workspaces** (`ceil($5,120 ÷ $56.99)`).

## Key Risks

- **One-time audits:** Users may leave after a single free audit unless alerts and invoice tracking drive recurring value.
- **Acquisition cost:** Paid keywords can push payback well past 6 months.
- **AI intake abuse:** Bot traffic could inflate Gemini spend without auth quotas alongside existing rate and character limits.
