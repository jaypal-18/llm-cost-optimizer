# Architecture — LLM Cost Optimizer

## System Overview

LLM Cost Optimizer uses a clean two-tier architecture separating the React single-page frontend (`client/`) from the Express 5 TypeScript REST API (`server/`). All financial calculations, pricing lookups, optimization sequencing, and optional AI extraction run exclusively on the backend.

```mermaid
flowchart LR
  User["User (Browser)"] --> UI["React SPA (Vite + Tailwind)"]
  UI <-->|sessionStorage| Storage["Browser Session Storage"]
  UI -->|"GET /api/health"| Health["healthRoutes"]
  UI -->|"GET /api/ai/status & POST /api/ai/parse"| AI["aiRoutes -> aiWorkloadService"]
  AI -->|"Backend-only API Key"| OpenAI["OpenAI Chat Completions (JSON Schema)"]
  UI -->|"POST /api/workloads/validate"| WL["workloadRoutes -> workloadSchema"]
  UI -->|"GET /api/pricing/catalogue"| Price["analysisRoutes -> pricingService"]
  UI -->|"POST /api/analysis/calculate"| Analysis["analysisRoutes -> optimizationService"]
  Analysis --> Cost["costCalculationService (BigInt moneyMath)"]
  Analysis --> Comp["modelComparisonService"]
  Cost --> Cat["data/pricingCatalogue.ts"]
  Comp --> Cat
```

---

## Request & Data Flow

1. **Workload Intake (`/analyze`):**
   - Users enter workloads manually or paste a plain-English description into AI-Assisted Intake.
   - Draft workloads persist automatically in browser `sessionStorage` under `llm-cost-optimizer:workloads:v1`.
   - When AI parsing is triggered, the frontend sends the text to `POST /api/ai/parse`. The backend wraps it inside `<untrusted_user_description>` tags, calls OpenAI with strict JSON Schema output, validates the returned JSON with Zod (`aiExtractionResponseSchema`), strips duplicate or null-field flags, and returns the draft for explicit user confirmation.
   - On submission, the frontend validates locally with Zod and sends payloads to `POST /api/workloads/validate`.
2. **Cost Calculation & Optimization (`/results`):**
   - The frontend reads validated workloads and saved assumption toggles (`llm-cost-optimizer:analysis-options:v1`) from `sessionStorage`, then posts to `POST /api/analysis/calculate`.
   - `calculateWorkloadsAggregate` resolves each model via `pricingService` (exact ID or alias match, never silent substitution) and computes token costs using `moneyMath.ts` (integer BigInt picodollars: `1 USD = 10^12 pico-USD`).
   - `buildModelComparison` evaluates all active verified models against the workload's token volume, task type, context window, and quality requirement (`Cost-sensitive`, `Balanced`, `Highest quality`).
   - `runFullCostAnalysis` runs five sequential optimization steps against the remaining eligible spend:
     1. Model Right-Sizing / Alternative
     2. Prompt Caching
     3. Batch Processing (respects `batchStacksWithCaching`)
     4. Intelligent Model Routing (0% default; user-configured scenario)
     5. Meterline Committed-Capacity Discount (OFF by default; 20% assignment assumption)
   - Results are serialized back to JSON with rounding performed only at display/serialization boundaries.

---

## Frontend vs. Backend Responsibilities

| Layer | Responsibilities | Key Modules |
| --- | --- | --- |
| **Frontend (`client/src`)** | Routing, landing page, interactive workload cards, AI draft review UI, `sessionStorage` persistence, client-side Zod validation, Recharts visualizations, model comparison tables, JSON export | `App.tsx`, `pages/LandingPage.tsx`, `pages/WorkloadPage.tsx`, `pages/ResultsPage.tsx`, `hooks/useWorkloadSession.ts`, `components/workload/*`, `components/dashboard/*`, `services/*` |
| **Backend (`server/src`)** | Environment validation, CORS allow-list, security headers, rate limiting, strict Zod payload validation, optional OpenAI extraction, pricing catalogue isolation, BigInt cost engine, sequential optimization engine, centralized error handling | `app.ts`, `config/env.ts`, `middleware/*`, `routes/*`, `controllers/*`, `data/pricingCatalogue.ts`, `utils/moneyMath.ts`, `services/*` |

---

## Key Technology Decisions

- **BigInt Picodollar Math (`moneyMath.ts`):** Eliminates IEEE 754 floating-point drift (e.g., `0.1 + 0.2 !== 0.3`) when summing costs across millions of tokens, multiple workloads, and sequential percentage discounts.
- **Pricing Separated from Calculation Logic:** `server/src/data/pricingCatalogue.ts` holds all verified official rates, URLs, and deprecation statuses as declarative data independent of `costCalculationService.ts`.
- **No LLM for Financial Calculations:** All dollar amounts, savings percentages, and annual projections are computed deterministically.
- **Express 5 + Zod v4 + Strict Mode TypeScript:** Ensures malformed payloads, negative counts, out-of-range percentages, and unrecognized keys are rejected with clean 4xx responses before reaching business logic.
- **Graceful Degradation Without API Keys:** Manual intake, cost calculation, optimization modeling, and model comparisons operate with zero external API keys.
- **Session-Only Storage (No Database Yet):** Avoids collecting sensitive user data or introducing premature auth/persistence complexity for the MVP.

---

## Scalability & Future Extensions

- **Stateless API Design:** Because calculation endpoints hold no server-side session state, multiple API instances can scale horizontally behind a load balancer.
- **Rate Limiting:** Currently uses an in-memory per-IP bucket map (`middleware/rateLimit.ts`). In a multi-instance production deployment, this should be replaced with a shared store (e.g., Redis).
- **Pricing Updates:** Moving `pricingCatalogue.ts` into a versioned database table with automated official-page diff checks would allow rate updates without redeploying code.
- **Optional Auth & Persistence:** Adding user accounts (e.g., Supabase, already present as an unused dependency) would allow saved historical analyses, multi-team workspaces, and spend trend tracking over time.
- **Bundle Code-Splitting:** The frontend Vite build emits a single ~935 kB JS chunk (mainly Recharts). Lazy-loading `/results` via `React.lazy` would keep the landing page bundle lightweight.
