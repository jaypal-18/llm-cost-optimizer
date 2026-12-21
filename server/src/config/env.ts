import 'dotenv/config';
import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(5000),
  CORS_ORIGIN: z.string().trim().min(1).default('http://localhost:5173'),
  JSON_BODY_LIMIT: z.string().trim().min(1).default('100kb'),
  GEMINI_API_KEY: z.string().trim().optional().default(''),
  GEMINI_MODEL: z.string().trim().optional().default(''),
  GEMINI_TIMEOUT_MS: z.coerce.number().int().min(1000).max(60000).default(20000),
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
  /^your[_-]/i,
  /^sk-[x*]+$/i,
  /^replace[_-]?me/i,
  /^changeme$/i,
  /^<.+>$/,
];

const PLACEHOLDER_MODEL_PATTERNS = [
  /^your[_-]/i,
  /^replace[_-]?me/i,
  /^changeme$/i,
  /^<.+>$/,
];

function normalizeModelName(raw: string): string {
  return raw.trim().replace(/^models\//i, '');
}

function isConfiguredApiKey(value: string): boolean {
  if (value.length < 10) {
    return false;
  }
  return !PLACEHOLDER_KEY_PATTERNS.some((pattern) => pattern.test(value));
}

function isConfiguredModel(value: string): boolean {
  const normalized = normalizeModelName(value);
  if (normalized.length < 2 || /\s/.test(normalized)) {
    return false;
  }
  return !PLACEHOLDER_MODEL_PATTERNS.some((pattern) => pattern.test(normalized));
}

export const env = {
  nodeEnv: parsed.data.NODE_ENV,
  port: parsed.data.PORT,
  allowedOrigins,
  jsonBodyLimit: parsed.data.JSON_BODY_LIMIT,
  geminiApiKey: parsed.data.GEMINI_API_KEY,
  geminiModel: normalizeModelName(parsed.data.GEMINI_MODEL),
  geminiTimeoutMs: parsed.data.GEMINI_TIMEOUT_MS,
  aiDescriptionMaxChars: parsed.data.AI_DESCRIPTION_MAX_CHARS,
};

export function isGeminiApiKeyConfigured(): boolean {
  return isConfiguredApiKey(env.geminiApiKey);
}

export function isGeminiModelConfigured(): boolean {
  return isConfiguredModel(env.geminiModel);
}

export function isGeminiConfigured(): boolean {
  return isGeminiApiKeyConfigured() && isGeminiModelConfigured();
}
