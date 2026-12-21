# Unit Economics (Hypothetical Model) — `UNIT_ECONOMICS.md`

> **Important:** All financial figures below are **hypothetical planning assumptions** created for business-model analysis. The current MVP is free, has no billing system, and has zero paying customers.

---

## Potential Revenue Model

A pragmatic freemium SaaS model aligns with the self-serve workflow:

- **Free Tier ($0/mo):** Unlimited session-only calculations, official pricing catalogue, sequential optimization analysis, and JSON export (no login required). Acts as the top-of-funnel acquisition engine.
- **Pro Team Plan ($49/mo per workspace):** Hypothetical paid tier offering saved multi-team workspaces, historical spend tracking, scheduled pricing-change alerts (e.g., upcoming model deprecations or introductory rate expirations), CSV/PDF executive reports, and optional usage-invoice import.
- **Agency / Consultancy Plan ($149/mo):** Hypothetical tier for AI consultancies managing unlimited client profiles and white-labeled audit exports.

For simplicity, the baseline model assumes a blended **ARPU of $59/mo** across paid workspaces.

---

## Estimated Operational Costs (Monthly, Hypothetical @ 100 Paid / 1,000 Total Active Users)

| Cost Component | Monthly Estimate (USD) | Basis / Assumption |
| --- | ---: | --- |
| Frontend static hosting (e.g., Vercel/Cloudflare) | $20 | Low bandwidth SPA serving cached assets |
| Backend API hosting (container/Node server) | $35 | Stateless Express API; CPU usage is minimal |
| Managed database (e.g., Postgres/Supabase Pro) | $25 | Only needed once saved workspaces launch |
| AI Intake API (`gpt-4o-mini` parsing) | $15 | ~3,000 parses/mo × ~$0.005/parse average |
| Domain, monitoring, & transactional email | $25 | Lightweight observability + alert emails |
| Payment processing fees (Stripe ~2.9% + $0.30) | $201 | Applied to $5,900 gross monthly revenue |
| **Total Variable + Infra Cost** | **$321/mo** | **~$3.21 per paid customer/mo** |

---

## Customer Acquisition Assumptions (Hypothetical)

- **Self-serve / Organic Blend:** Content, community launches, and direct outreach yield an assumed **free-to-paid conversion rate of 5%–10%** among activated teams that analyze 2+ workloads.
- **Assumed CAC (Blended):** **$120/customer** (factoring founder time/content production value and modest targeted sponsorships once validated).
- **Assumed Monthly Churn:** **5%/mo** (implied average lifetime of 20 months; LTV ≈ `$59 × 0.945 / 0.05` ≈ **$1,115** gross margin LTV).

---

## Profitability Snapshot (Hypothetical)

- **Gross Revenue (100 paid workspaces × $59):** `$5,900/mo`
- **Gross Profit (after infra + Stripe):** `$5,579/mo` (**~94.6% gross margin**)
- **CAC Payback Period:** `$120 / ($59 × 0.946)` ≈ **2.2 months**
- **LTV : CAC Ratio:** `~$1,115 : $120` ≈ **9.3×** (note: early-stage real ratios are typically lower once founder sales time and higher churn are accounted for)

## Key Sensitivities & Risks

1. **Free-to-Paid Friction:** Teams may run one free audit, implement the recommendations, and never return unless ongoing pricing-drift alerts and invoice-comparison features create recurring value.
2. **CAC Uncertainty:** Paid acquisition in developer/FinOps keywords can easily push CAC above $400+, extending payback beyond 7 months.
3. **AI Cost Abuse:** Without rate limiting and auth caps on `/api/ai/parse`, bot traffic could spike OpenAI API spend; current IP-based rate limiting and character caps mitigate this in the MVP.
