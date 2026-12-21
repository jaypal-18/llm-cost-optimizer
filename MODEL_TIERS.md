# Model Capability Tiers — `MODEL_TIERS.md`

LLM Cost Optimizer never invents numerical benchmark scores or synthetic accuracy percentages. Instead, it groups verified models into three qualitative **capability tiers** grounded in official provider positioning and documentation.

---

## Tier Definitions

| Tier | Rank | Intended Quality Requirement | Typical Use Cases | Models in Catalogue (Active Verified) |
| --- | :---: | --- | --- | --- |
| **`economy`** | 1 | `Cost-sensitive` | High-volume classification, tagging, structured extraction, simple FAQ chat, request routing | `gpt-5-nano`, `gpt-4.1-nano`, `gpt-4o-mini`, `claude-haiku-5-5`, `deepseek-flash`, `mistral-small-4`, `llama-3.1-8b-instant` |
| **`balanced`** | 2 | `Balanced` | Production customer support chat, multi-step summarization, document extraction, general assistants | `gpt-5-mini`, `gpt-4.1-mini`, `claude-sonnet-5-5`, `gemini-3.8-flash`, `llama-3.3-70b-versatile` |
| **`flagship`** | 3 | `Highest quality` | Complex reasoning, nuanced synthesis, long-context analysis, high-stakes or ambiguous tasks | `gpt-5`, `gpt-4.1`, `gpt-4o`, `claude-opus-5-5`, `deepseek-v4-pro`, `mistral-large-4` |

Deprecated/retired models retained strictly for migration awareness:
- `claude-3-7-sonnet-20250219` (`balanced`, retired) → migrate to `claude-sonnet-5-5`
- `claude-3-5-haiku-20241022` (`economy`, retired/unavailable) → migrate to `claude-haiku-5-5`
- `gemini-2.5-pro` (`flagship`, deprecated) → migrate to `gemini-3.8-flash`
- `gemini-2.5-flash` (`economy`, deprecated) → migrate to `gemini-3.8-flash`
- `gemini-2.0-flash` (`economy`, shut down) → migrate to `gemini-3.8-flash`
- `deepseek-chat` (`economy`, retired/unavailable) → migrate to `deepseek-flash`
- `deepseek-reasoner` (`flagship`, retired/unavailable) → migrate to `deepseek-v4-pro`

---

## Suitability Rules (`modelComparisonService.ts`)

1. **Minimum Tier Enforcement:**
   - `Highest quality` → only `flagship` models can be marked `recommended` or `suitable`.
   - `Balanced` → `balanced` or `flagship` models qualify.
   - `Cost-sensitive` → all tiers (`economy`, `balanced`, `flagship`) qualify.
   - Any model below the required minimum tier is labeled `downgrade_risk` ("Quality Risk") rather than recommended.
2. **Task Compatibility:** Each model declares `suitableTasks` (`Chat`, `Classification`, `Summarization`, `Extraction`, `Other`). Candidates missing the workload's task type are labeled `downgrade_risk`.
3. **Context Window Guard:** If `workload.avgInputTokens > model.contextWindowTokens`, the model is disqualified from automatic recommendation and flagged with a warning.
4. **Deprecated Replacement Preference:** If the current model has a `recommendedReplacementId`, that official replacement is prioritized in tie-breaking.
5. **Cross-Provider Caution:** Comparisons across different vendors explicitly warn that switching requires prompt regression testing, tokenizer difference checks, latency testing, and privacy/data-residency review.

---

## Primary References

- OpenAI Pricing & Model Overview: https://openai.com/api/pricing
- Anthropic Pricing & Deprecations: https://docs.claude.com/en/docs/about-claude/pricing and https://docs.claude.com/en/docs/about-claude/model-deprecations
- Google Gemini API Pricing: https://ai.google.dev/gemini-api/docs/pricing
- DeepSeek API Pricing: https://api-docs.deepseek.com/quick_start/pricing/
- Mistral Models & Pricing: https://docs.mistral.ai/getting-started/models/
- Groq Pricing: https://groq.com/pricing

---

## Comparison Limitations

- **No Task-Specific Accuracy Guarantees:** Qualitative tiers reflect vendor positioning, not your application's specific prompts, rubric, or edge cases. Always run offline evals on representative samples before migrating traffic.
- **Tokenizer Differences:** Input/output token counts vary slightly across providers (e.g., OpenAI vs. Anthropic vs. Llama tokenizers). Comparisons assume identical token counts for apples-to-apples pricing estimation.
- **Reasoning/Thinking Tokens Excluded:** Hidden reasoning tokens billed as output tokens vary by prompt complexity and are not auto-estimated.
- **Latency & Compliance:** Inference speed (e.g., Groq LPU throughput), regional data residency, SOC2/HIPAA/GDPR terms, and uptime SLAs are qualitative trade-offs users must verify independently.
