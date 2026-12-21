import {
  AI_PROVIDERS,
  QUALITY_REQUIREMENTS,
  TASK_TYPES,
  type AIProvider,
  type ExtractedWorkloadData,
  type QualityRequirement,
  type TaskType,
  type WorkloadDraft,
  type WorkloadEditableField,
} from '../types/workload';

export const PROVIDER_MODEL_PLACEHOLDERS: Record<AIProvider, string> = {
  OpenAI: 'e.g. gpt-5, gpt-4.1, gpt-4o, gpt-4o-mini',
  Anthropic: 'e.g. claude-opus-5-5, claude-sonnet-5-5, claude-haiku-5-5',
  Google: 'e.g. gemini-3.8-flash, gemini-2.5-pro',
  DeepSeek: 'e.g. deepseek-flash, deepseek-v4-pro',
  Mistral: 'e.g. mistral-large-4, mistral-small-4',
  Groq: 'e.g. llama-3.3-70b-versatile, llama-3.1-8b-instant',
};

export const TASK_TYPE_DESCRIPTIONS: Record<TaskType, string> = {
  Chat: 'Multi-turn conversational assistants and support bots',
  Classification: 'Intent detection, routing, sentiment, or moderation',
  Summarization: 'Condensing documents, tickets, or meeting transcripts',
  Extraction: 'Structured JSON, entity, or field parsing from text',
  Other: 'Code generation, translation, or custom workflows',
};

export const QUALITY_DESCRIPTIONS: Record<QualityRequirement, string> = {
  'Cost-sensitive': 'Prioritize aggressive cost reduction where slight tradeoffs are acceptable',
  Balanced: 'Preserve strong output reliability while capturing practical savings',
  'Highest quality': 'Maintain frontier-level reasoning and accuracy with minimal risk',
};

export function createWorkloadId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `wl-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function createEmptyWorkload(): WorkloadDraft {
  return {
    id: createWorkloadId(),
    name: '',
    provider: '',
    modelIdentifier: '',
    monthlyRequests: '',
    avgInputTokens: '',
    avgOutputTokens: '',
    taskType: '',
    qualityRequirement: '',
    repeatedPromptPrefixPercent: '0',
    batchEligiblePercent: '0',
    optionalMonthlyBillUsd: '',
  };
}

export function getModelPlaceholder(provider: AIProvider | ''): string {
  if (!provider) {
    return 'e.g. gpt-4o, claude-3-7-sonnet, gemini-2.5-flash';
  }
  return PROVIDER_MODEL_PLACEHOLDERS[provider];
}

export function formatInteger(value: number): string {
  return new Intl.NumberFormat('en-US').format(value);
}

export function isValidProvider(value: unknown): value is AIProvider {
  return typeof value === 'string' && (AI_PROVIDERS as readonly string[]).includes(value);
}

export function isValidTaskType(value: unknown): value is TaskType {
  return typeof value === 'string' && (TASK_TYPES as readonly string[]).includes(value);
}

export function isValidQualityRequirement(value: unknown): value is QualityRequirement {
  return (
    typeof value === 'string' && (QUALITY_REQUIREMENTS as readonly string[]).includes(value)
  );
}

export const WORKLOAD_FIELD_LABELS: Record<WorkloadEditableField, string> = {
  name: 'Workload name',
  provider: 'AI provider',
  modelIdentifier: 'Model identifier',
  monthlyRequests: 'Monthly request volume',
  avgInputTokens: 'Average input tokens',
  avgOutputTokens: 'Average output tokens',
  taskType: 'Task type',
  qualityRequirement: 'Quality requirement',
  repeatedPromptPrefixPercent: 'Repeated prompt-prefix (%)',
  batchEligiblePercent: 'Batch-eligible requests (%)',
  optionalMonthlyBillUsd: 'Reported monthly bill (USD)',
};

export function extractedWorkloadToDraft(extracted: ExtractedWorkloadData): WorkloadDraft {
  return {
    id: createWorkloadId(),
    name: extracted.name ?? '',
    provider: extracted.provider ?? '',
    modelIdentifier: extracted.modelIdentifier ?? '',
    monthlyRequests:
      extracted.monthlyRequests !== null ? String(extracted.monthlyRequests) : '',
    avgInputTokens:
      extracted.avgInputTokens !== null ? String(extracted.avgInputTokens) : '',
    avgOutputTokens:
      extracted.avgOutputTokens !== null ? String(extracted.avgOutputTokens) : '',
    taskType: extracted.taskType ?? '',
    qualityRequirement: extracted.qualityRequirement ?? '',
    repeatedPromptPrefixPercent:
      extracted.repeatedPromptPrefixPercent !== null
        ? String(extracted.repeatedPromptPrefixPercent)
        : '',
    batchEligiblePercent:
      extracted.batchEligiblePercent !== null ? String(extracted.batchEligiblePercent) : '',
    optionalMonthlyBillUsd:
      extracted.optionalMonthlyBillUsd !== null
        ? String(extracted.optionalMonthlyBillUsd)
        : '',
  };
}
