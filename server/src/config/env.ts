import 'dotenv/config';
import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(5000),
  CORS_ORIGIN: z.string().trim().min(1).default('http://localhost:5173'),
  JSON_BODY_LIMIT: z.string().trim().min(1).default('100kb'),
  OPENAI_API_KEY: z.string().trim().optional().default(''),
  OPENAI_MODEL: z.string().trim().min(1).default('gpt-4o-mini'),
  OPENAI_TIMEOUT_MS: z.coerce.number().int().min(1000).max(60000).default(20000),
  AI_DESCRIPTION_MAX_CHARS: z.coerce.number().int().min(200).max(20000).default(4000),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('Invalid environment configuration:', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

const allowedOrigins = parsed.data.CORS_ORIGIN.split(',')
  .map((origin) => origin.trim())
  .filter((origin) => origin.length > 0);

const PLACEHOLDER_KEY_PATTERNS = [
  /^your[_-]?openai[_-]?api[_-]?key/i,
  /^sk-[x*]+$/i,
  /^replace[_-]?me/i,
  /^changeme$/i,
];

function isConfiguredApiKey(value: string): boolean {
  if (value.length < 10) {
    return false;
  }
  return !PLACEHOLDER_KEY_PATTERNS.some((pattern) => pattern.test(value));
}

export const env = {
  nodeEnv: parsed.data.NODE_ENV,
  port: parsed.data.PORT,
  allowedOrigins,
  jsonBodyLimit: parsed.data.JSON_BODY_LIMIT,
  openAiApiKey: parsed.data.OPENAI_API_KEY,
  openAiModel: parsed.data.OPENAI_MODEL,
  openAiTimeoutMs: parsed.data.OPENAI_TIMEOUT_MS,
  aiDescriptionMaxChars: parsed.data.AI_DESCRIPTION_MAX_CHARS,
} as const;

export function isOpenAIConfigured(): boolean {
  return isConfiguredApiKey(env.openAiApiKey);
}
