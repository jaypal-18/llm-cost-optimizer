export const AI_PROVIDERS = [
  'OpenAI',
  'Anthropic',
  'Google',
  'DeepSeek',
  'Mistral',
  'Groq',
] as const;

export type AIProvider = (typeof AI_PROVIDERS)[number];

export const TASK_TYPES = [
  'Chat',
  'Classification',
  'Summarization',
  'Extraction',
  'Other',
] as const;

export type TaskType = (typeof TASK_TYPES)[number];

export const QUALITY_REQUIREMENTS = [
  'Cost-sensitive',
  'Balanced',
  'Highest quality',
] as const;

export type QualityRequirement = (typeof QUALITY_REQUIREMENTS)[number];

export interface WorkloadDraft {
  id: string;
  name: string;
  provider: AIProvider | '';
  modelIdentifier: string;
  monthlyRequests: string;
  avgInputTokens: string;
  avgOutputTokens: string;
  taskType: TaskType | '';
  qualityRequirement: QualityRequirement | '';
  repeatedPromptPrefixPercent: string;
  batchEligiblePercent: string;
  optionalMonthlyBillUsd: string;
}

export type WorkloadEditableField = keyof Omit<WorkloadDraft, 'id'>;

export interface WorkloadEntry {
  id: string;
  name: string;
  provider: AIProvider;
  modelIdentifier: string;
  monthlyRequests: number;
  avgInputTokens: number;
  avgOutputTokens: number;
  taskType: TaskType;
  qualityRequirement: QualityRequirement;
  repeatedPromptPrefixPercent: number;
  batchEligiblePercent: number;
  optionalMonthlyBillUsd?: number;
}

export type WorkloadFieldErrors = Partial<Record<WorkloadEditableField, string>>;
