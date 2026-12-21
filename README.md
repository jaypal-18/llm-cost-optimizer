# LLM Cost Optimizer

LLM Cost Optimizer helps engineering and finance teams estimate their LLM API spend and identify concrete, non-double-counted cost optimization opportunities from structured workload statistics — without inspecting raw customer conversations or storing API keys in the browser.

> **Estimate Disclaimer:** All costs and savings produced by this application are deterministic **estimates** derived from user-provided usage statistics, published official provider pricing verified on `2026-12-20`, and explicitly stated optimization assumptions. They do not represent actual billed spend or guaranteed savings.

---

## Project Demo

Watch the complete project demonstration:

[▶ Watch Project Demo](https://youtu.be/fQ2ns_sDf_g3xyz)

## Features

- **Landing Page (`/`):** Clear product positioning, step-by-step workflow overview, and summary of optimization levers.
- **Multi-Workload Intake (`/analyze`):** Create, edit, collapse, validate, and delete up to 25 AI workload cards with automatic browser `sessionStorage` persistence.
- **AI-Assisted Natural-Language Intake:** Optional backend-only OpenAI extraction (`POST /api/ai/parse`) that converts plain-English descriptions into structured draft fields, flags approximate/inferred values, leaves missing fields blank (`null`), and requires explicit user review and confirmation before adding. Manual entry works fully when no API key is configured.
- **Official Multi-Provider Pricing Catalogue (`GET /api/pricing/catalogue`):** Verified USD per-1M-token rates across OpenAI, Anthropic, Google Gemini, DeepSeek, Mistral, and Groq, including documented prompt-caching and batch API pricing. Deprecated and unavailable models are explicitly flagged rather than silently substituted.
- **Deterministic BigInt Cost Engine (`POST /api/analysis/calculate`):** Pure backend calculation engine using exact integer-scaled BigInt picodollars to avoid IEEE 754 floating-point drift. Never uses an LLM for financial math.
- **Sequential, Non-Double-Counted Optimization Engine:** Applies five ordered steps against remaining eligible spend:
  1. Model Right-Sizing / Alternative (respects task type, context window, and quality tier)
  2. Prompt Caching (uses documented cached-input rate × configurable hit-rate assumption)
  3. Batch Processing (flags live `Chat` workloads as `conditional`; respects non-stacking rules such as Groq)
  4. Intelligent Model Routing (defaults to `0%` simple traffic — configurable user scenario, never invented)
  5. Meterline Committed-Capacity Discount (defaults to OFF, configurable `20%` — explicitly labeled as an assignment assumption)
- **Results Dashboard (`/results`):** Responsive dashboard with summary KPI cards, reference-bill comparison note, interactive assumptions panel, Recharts cost & strategy breakdown charts, per-workload table, step-by-step strategy audit, full model comparison table, pricing source links, and real JSON export.

---

## Technology Stack

- **Frontend (`client/`):** React 19, TypeScript, Vite 8, Tailwind CSS v4, React Router v7, Zod v4, Axios, Recharts, Lucide React.
- **Backend (`server/`):** Node.js (v26 tested), Express 5, TypeScript, Zod v4, `cors`, `dotenv`, `openai` SDK (optional backend-only AI intake).
- **Testing:** Node.js built-in test runner (`node:test` + `node:assert/strict`) executed via `tsx`.
- **CI:** GitHub Actions (`.github/workflows/ci.yml`).

> Note: `@supabase/supabase-js` and `resend` remain listed in `server/package.json` from initial setup, but are not currently imported or required to run the application.

---

## Prerequisites

- Node.js 22+ (tested on Node `v26.13.1`)
- npm 10+ (tested on npm `11.20.0`)
- Optional: An OpenAI API key in `server/.env` if you want to enable AI-assisted natural-language workload parsing.

---

## Installation

```bash
# Backend dependencies
cd server
npm install

# Frontend dependencies
cd ../client
npm install
```

---

## Environment Configuration

Copy the example environment files (never commit real `.env` files):

```bash
# Backend
cp server/.env.example server/.env

# Frontend
cp client/.env.example client/.env
```

### `server/.env` Variables

| Variable | Default | Purpose |
| --- | --- | --- |
| `PORT` | `5000` | HTTP port for the Express API server |
| `NODE_ENV` | `development` | `development`, `test`, or `production` |
| `CORS_ORIGIN` | `http://localhost:5173` | Comma-separated allowed browser origins |
| `JSON_BODY_LIMIT` | `100kb` | Maximum request payload size |
| `OPENAI_API_KEY` | *(empty)* | Optional backend-only key for `/api/ai/parse` |
| `OPENAI_MODEL` | `gpt-4o-mini` | Model used for structured workload extraction |
| `OPENAI_TIMEOUT_MS` | `20000` | Timeout in ms for OpenAI API calls |
| `AI_DESCRIPTION_MAX_CHARS` | `4000` | Max characters accepted by `/api/ai/parse` |

### `client/.env` Variables

| Variable | Default | Purpose |
| --- | --- | --- |
| `VITE_API_BASE_URL` | `http://localhost:5000` | Base URL for backend API requests |

---

## Running Frontend and Backend

Open two terminals:

```bash
# Terminal 1 — Backend API (http://localhost:5000)
cd server
npm run dev
```

```bash
# Terminal 2 — Frontend App (http://localhost:5173)
cd client
npm run dev
```

### Useful Scripts

| Workspace | Command | Description |
| --- | --- | --- |
| `server` | `npm run typecheck` | Run TypeScript type check (`tsc --noEmit`) |
| `server` | `npm run build` | Compile TypeScript to `server/dist` |
| `server` | `npm start` | Start compiled production API server |
| `server` | `npm test` | Run automated unit & API integration tests |
| `client` | `npm run lint` | Run ESLint across frontend source |
| `client` | `npm run build` | Type-check (`tsc -b`) and build Vite bundle |
| `client` | `npm run preview` | Preview production frontend build locally |

---

## Screenshots & Demo Video

- **Landing Page Screenshot:** `TODO — Add screenshot before final submission`
- **Workload Intake Screenshot:** `TODO — Add screenshot before final submission`
- **Results Dashboard Screenshot:** `TODO — Add screenshot before final submission`
- **Demo Video Link:** `PENDING — Record and attach walkthrough URL before submission`

---

## Documentation Index

- [ARCHITECTURE.md](./ARCHITECTURE.md) — System design, data flow, and scalability notes
- [PRICING_SOURCES.md](./PRICING_SOURCES.md) — Official pricing catalogue and verification snapshot
- [MODEL_TIERS.md](./MODEL_TIERS.md) — Capability tier definitions and comparison limitations
- [PROMPTS.md](./PROMPTS.md) — AI intake system prompt, JSON schema, and guardrails
- [TESTS.md](./TESTS.md) — Automated test suite and actual executed results
- [BUILD_LOG.md](./BUILD_LOG.md) — Six-day development progress log
- [RETRO.md](./RETRO.md) — Project retrospective
- [GTM.md](./GTM.md) — Go-to-market plan (first 100 users)
- [UNIT_ECONOMICS.md](./UNIT_ECONOMICS.md) — Hypothetical unit economics model
- [CUSTOMER_CONVERSATIONS.md](./CUSTOMER_CONVERSATIONS.md) — Interview templates (`PENDING`)
- [LANDING_COPY.md](./LANDING_COPY.md) — Landing page copy and FAQ
- [METRICS.md](./METRICS.md) — Product metrics and measurement plan
