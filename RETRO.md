# Project Retrospective — `RETRO.md`

> Note: Answers below are grounded directly in the actual implementation and engineering decisions of this repository. Personal author reflections that require the student's own voice are marked `PENDING` for final review before submission.

---

### 1. What went well during development?

The strongest outcome of the project is the clean separation between deterministic financial logic, declarative pricing data, and optional AI assistance. Building `moneyMath.ts` on exact integer-scaled BigInt picodollars prevented IEEE 754 rounding drift across multi-workload totals and sequential percentage discounts, making the core engine trustworthy and straightforward to test. Keeping `pricingCatalogue.ts` completely separate from `costCalculationService.ts` also paid off immediately during live verification: updating `gemini-2.5-pro` to `deprecated` required changing one data record rather than touching calculation formulas or UI logic. Similarly, isolating AI workload parsing (`aiWorkloadService.ts`) behind strict Zod schemas and explicit user review allowed manual workload entry, cost calculation, and optimization modeling to remain 100% functional even without an `OPENAI_API_KEY`. On the frontend, reusing the existing Tailwind v4 design system and Recharts dependency let us assemble a responsive Results Dashboard with interactive assumption controls, charts, and a detailed model comparison table without adding unnecessary packages. Finally, adding 26 automated backend unit and API integration tests caught a real subtle edge case (handling zero-spend batch/Meterline eligibility and a `pricingSourceUrl` fallback bug on unknown models) before submission.

*Author personal reflection:* `PENDING — add any personal highlights from working on this project.`

---

### 2. What was the hardest technical challenge and how did you solve it?

The trickiest challenge was preventing savings double-counting while accurately modeling real-world provider rules across five interacting optimization levers. Naively summing percentage discounts—say, 60% from model right-sizing plus 50% from caching plus 50% from batching—produces impossible savings exceeding 100% of the bill. To solve this, `optimizationService.ts` tracks remaining un-optimized input and output costs separately in BigInt picodollars and applies each lever strictly sequentially: model right-sizing swaps `activeModel` and recomputes base rates first; prompt caching discounts only the effective repeated prefix (`prefix% × hitRate%`) on remaining input cost; batch processing applies to remaining post-cache spend and explicitly branches on `batchStacksWithCaching` because Groq documents that caching and Batch API discounts do not stack; intelligent routing defaults to `0%` (never inventing traffic splits) and scales proportionally against remaining spend; and the 20% Meterline committed-capacity discount defaults to OFF as a labeled assignment assumption. Writing explicit mathematical invariant tests verifying `optimized >= 0`, `savings <= baseline`, and `sum(stepSavings) === totalSavings` gave concrete proof that the sequencing holds under edge cases.

---

### 3. What would you do differently if starting over?

First, I would define and mount all backend routes and automated tests alongside each feature milestone instead of accumulating an untracked batch of services before wiring `analysisRoutes.ts` into `app.ts`. Wiring the test runner (`tsx --test`) on Day 1 would have caught small integration issues like the stray text in `server/.env.example`, the non-stacking edge case on zero requests, and the hardcoded fallback URL much earlier. Second, I would remove or defer unused starter dependencies (`@supabase/supabase-js` and `resend` in `server/package.json`) until authentication or email reporting is genuinely in scope, keeping the dependency footprint lean and reducing audit surface. Third, I would introduce route-level code splitting (`React.lazy` on `/results`) from the start so the landing page does not download Recharts in the initial Vite bundle. Finally, I would schedule the three user interviews earlier in the week so real feedback from teams managing LLM bills could shape the default assumption controls and model-comparison columns rather than remaining pending at the end.

---

### 4. What did you learn about security, reliability, and AI integration?

Building an AI-assisted intake flow reinforced the principle that LLM output should always be treated as untrusted input—just like raw external HTTP data. Wrapping user text inside `<untrusted_user_description>` tags, enforcing strict JSON Schema output, validating every returned field and range with Zod, stripping flags for `null` fields, and forcing human confirmation before adding a draft card prevents both prompt-injection side effects and silent hallucinated defaults. Crucially, refusing to let the LLM calculate token math eliminated an entire class of financial reliability bugs. On the backend, applying `x-powered-by` removal, lightweight security headers (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`), strict CORS allow-lists, JSON payload caps (`100kb`), rate limiting, and sanitized error responses without stack traces demonstrated how strong baseline defenses can be built without complex middleware stacks. Keeping `OPENAI_API_KEY` strictly server-side and checking for placeholder key strings ensured safe failure when keys are omitted or misconfigured.

---

### 5. What remains unfinished and what would you prioritize next?

Three submission items require real human input and cannot be automated honestly: completing three actual customer interviews (`CUSTOMER_CONVERSATIONS.md`), recording screenshots and a demo walkthrough video (`README.md`), and running a manual end-to-end check with a live `OPENAI_API_KEY` if AI intake is demonstrated live. From an engineering perspective, the highest-value next priorities would be: (1) adding Playwright or React Testing Library E2E/component tests covering the full `/analyze` → `/results` browser journey; (2) lazy-loading `/results` to reduce the main JS bundle below 500 kB; (3) adding an automated pricing-verification script that monitors official provider pricing pages (especially ahead of Google's announced January 1, 2027 `gemini-3.8-flash` rate change from `$0.75/$3.75` to `$1.50/$7.50`); (4) replacing the in-memory rate limiter with a shared store like Redis for multi-instance hosting; and (5) optionally integrating Supabase auth and persistence so teams can save snapshots and compare actual invoices against estimates over time.

*Final personal sign-off:* `PENDING — confirm priority order matches your post-submission goals.`
