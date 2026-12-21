# Official LLM Pricing Sources

- **Catalogue File:** `server/src/data/pricingCatalogue.ts`
- **Catalogue Version:** `2026-12-20.1`
- **Verification Date:** `2026-12-20`
- **Currency & Unit:** USD per 1,000,000 tokens (`per_1m_tokens`)

> All rates below were checked against official provider documentation and pricing pages on `2026-12-20`. Models whose active prices are retired/unverified are explicitly marked `deprecated` or `unavailable` — prices are never invented or silently substituted.

---

## Active & Historical Pricing Table

| Provider | Model Identifier | Display Name | Input / 1M | Output / 1M | Cached Input / 1M | Batch In / Out (Discount) | Batch Stacks w/ Cache | Status | Source URL |
| --- | --- | --- | ---: | ---: | ---: | --- | :---: | --- | --- |
| OpenAI | `gpt-5` | GPT-5 | $1.25 | $10.00 | $0.125 | $0.625 / $5.00 (50%) | Yes | `verified` | https://openai.com/api/pricing |
| OpenAI | `gpt-5-mini` | GPT-5 mini | $0.25 | $2.00 | $0.025* | $0.125 / $1.00 (50%) | Yes | `verified` | https://openai.com/api/pricing |
| OpenAI | `gpt-5-nano` | GPT-5 nano | $0.05 | $0.40 | $0.005* | $0.025 / $0.20 (50%) | Yes | `verified` | https://openai.com/api/pricing |
| OpenAI | `gpt-4.1` | GPT-4.1 | $2.00 | $8.00 | $0.50 | $1.00 / $4.00 (50%) | Yes | `verified` | https://openai.com/api/pricing |
| OpenAI | `gpt-4.1-mini` | GPT-4.1 mini | $0.40 | $1.60 | $0.10 | $0.20 / $0.80 (50%) | Yes | `verified` | https://openai.com/api/pricing |
| OpenAI | `gpt-4.1-nano` | GPT-4.1 nano | $0.10 | $0.40 | $0.025* | $0.05 / $0.20 (50%) | Yes | `verified` | https://openai.com/api/pricing |
| OpenAI | `gpt-4o` | GPT-4o | $2.50 | $10.00 | $1.25 | $1.25 / $5.00 (50%) | Yes | `verified` | https://openai.com/api/pricing |
| OpenAI | `gpt-4o-mini` | GPT-4o mini | $0.15 | $0.60 | $0.075 | $0.075 / $0.30 (50%) | Yes | `verified` | https://openai.com/api/pricing |
| Anthropic | `claude-opus-5-5` | Claude Opus 5.5 | $4.00 | $20.00 | $0.20 | $2.00 / $10.00 (50%) | Yes | `verified` | https://docs.claude.com/en/docs/about-claude/pricing |
| Anthropic | `claude-sonnet-5-5` | Claude Sonnet 5.5 | $2.00 | $10.00 | $0.10 | $1.00 / $5.00 (50%) | Yes | `verified` | https://docs.claude.com/en/docs/about-claude/pricing |
| Anthropic | `claude-haiku-5-5` | Claude Haiku 5.5 | $0.10 | $0.50 | $0.01 | $0.05 / $0.25 (50%) | Yes | `verified` | https://docs.claude.com/en/docs/about-claude/pricing |
| Anthropic | `claude-3-7-sonnet-20250219` (alias: `claude-3-7-sonnet`) | Claude 3.7 Sonnet (Retired) | $3.00 | $15.00 | N/A | N/A | No | `deprecated` | https://docs.claude.com/en/docs/about-claude/model-deprecations |
| Anthropic | `claude-3-5-haiku-20241022` (alias: `claude-3-5-haiku`) | Claude 3.5 Haiku (Retired) | N/A | N/A | N/A | N/A | No | `unavailable` | https://docs.claude.com/en/docs/about-claude/model-deprecations |
| Google | `gemini-3.8-flash` | Gemini 3.8 Flash | $0.75 | $3.75 | $0.075 | $0.375 / $1.875 (50%) | Yes | `verified` | https://ai.google.dev/gemini-api/docs/pricing |
| Google | `gemini-2.5-pro` | Gemini 2.5 Pro (Deprecated) | $1.25 | $10.00 | N/A | $0.625 / $5.00 (50%) | Yes | `deprecated` | https://ai.google.dev/gemini-api/docs/pricing |
| Google | `gemini-2.5-flash` | Gemini 2.5 Flash (Deprecated) | $0.30 | $2.50 | $0.03 | $0.15 / $1.25 (50%) | Yes | `deprecated` | https://ai.google.dev/gemini-api/docs/pricing |
| Google | `gemini-2.0-flash` | Gemini 2.0 Flash (Shut Down) | $0.10 | $0.40 | N/A | N/A | No | `deprecated` | https://ai.google.dev/gemini-api/docs/pricing |
| DeepSeek | `deepseek-flash` (alias: `deepseek-v4.1-flash`) | DeepSeek Flash (V4.1) | $0.30 | $1.20 | $0.006 | N/A | No | `verified` | https://api-docs.deepseek.com/quick_start/pricing/ |
| DeepSeek | `deepseek-v4-pro` | DeepSeek V4 Pro | $1.32 | $3.96 | $0.044 | N/A | No | `verified` | https://api-docs.deepseek.com/quick_start/pricing/ |
| DeepSeek | `deepseek-chat` | DeepSeek Chat (Retired) | N/A | N/A | N/A | N/A | No | `unavailable` | https://api-docs.deepseek.com/quick_start/pricing/ |
| DeepSeek | `deepseek-reasoner` | DeepSeek Reasoner (Retired) | N/A | N/A | N/A | N/A | No | `unavailable` | https://api-docs.deepseek.com/quick_start/pricing/ |
| Mistral | `mistral-large-4` (alias: `mistral-large-latest`) | Mistral Large 4 | $0.70 | $2.10 | $0.07 | $0.35 / $1.05 (50%) | Yes | `verified` | https://docs.mistral.ai/getting-started/models/ |
| Mistral | `mistral-small-4` (alias: `mistral-small-latest`) | Mistral Small 4 | $0.15 | $0.60 | N/A | $0.075 / $0.30 (50%) | No | `verified` | https://docs.mistral.ai/getting-started/models/ |
| Groq | `llama-3.3-70b-versatile` | Llama 3.3 70B Versatile (Groq) | $0.59 | $0.79 | $0.295 | $0.295 / $0.395 (50%) | **No** | `verified` | https://groq.com/pricing |
| Groq | `llama-3.1-8b-instant` | Llama 3.1 8B Instant (Groq) | $0.05 | $0.08 | $0.025 | $0.025 / $0.04 (50%) | **No** | `verified` | https://groq.com/pricing |

*\*Note on OpenAI mini/nano cached rates: Some third-party resellers display rounded 2-decimal cached rates ($0.03/$0.01/$0.03). The catalogue stores the exact discount-derived rates from OpenAI's 90% (`gpt-5` family) and 75% (`gpt-4.1` family) cached-input discount rules.*

---

## Provider-Specific Notes & Assumptions

1. **OpenAI:** Automatic prompt caching and 50% Batch API (24h SLA) apply to active GPT-5, GPT-4.1, and GPT-4o models. Reasoning/thinking tokens on reasoning models are billed at output rates; this tool models average user-supplied output tokens without guessing hidden reasoning overhead.
2. **Anthropic:**
   - Standard rates for `claude-haiku-5-5` apply to prompts ≤ 100K tokens ($0.50/$2.50 per 1M above 100K).
   - Prompt cache *writes* (5-minute TTL) incur a `1.25×` base input surcharge; US-only data residency (`inference_geo`) adds a `1.1×` multiplier. Neither surcharge is automatically added unless explicitly modeled.
   - `claude-3-7-sonnet-20250219` and `claude-3-5-haiku-20241022` were retired on February 19, 2026.
3. **Google Gemini:**
   - `gemini-3.8-flash` uses introductory pricing (`$0.75/$3.75`, cached `$0.075`) through **December 31, 2026**. Standard pricing increases to `$1.50/$7.50` (cached `$0.15`) on **January 1, 2027**. Hourly context-cache storage (`$0.50/1M tokens/hr` intro) is noted but excluded from token-only estimates.
   - `gemini-2.5-pro` is marked `deprecated` because Google AI Studio deprecated direct selection and auto-routes requests to `gemini-3.8-flash`. Historical ≤200K rates (`$1.25/$10.00`) are retained strictly for migration comparison.
4. **DeepSeek:** Conservative **peak UTC** rates are modeled. Off-peak scheduling cuts DeepSeek rates by 50%. No dedicated Batch API rate is modeled in this catalogue.
5. **Mistral:** Regional data-processing endpoints add a +10% surcharge (not modeled by default). Cached input pricing for `mistral-small-4` is not documented in the catalogue, so prompt caching is conservatively skipped.
6. **Groq:** Groq explicitly documents that **Batch API (50% off) does NOT stack with prompt caching (50% off)**. The optimization engine enforces this rule directly in `optimizationService.ts` so batch savings only capture the incremental reduction over post-cache spend.
7. **Meterline Committed-Capacity Discount:** The configurable 20% discount is an **explicit assignment assumption** (disabled by default in the dashboard), NOT an official standard discount published by every provider.
