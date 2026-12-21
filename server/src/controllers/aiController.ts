import type { NextFunction, Request, Response } from 'express';
import {
  env,
  isGeminiApiKeyConfigured,
  isGeminiModelConfigured,
} from '../config/env.js';
import { aiParseRequestSchema } from '../schemas/workloadSchema.js';
import { parseWorkloadDescription } from '../services/aiWorkloadService.js';

export function getAiStatusController(_req: Request, res: Response): void {
  const apiKeyConfigured = isGeminiApiKeyConfigured();
  const modelConfigured = isGeminiModelConfigured();
  const configured = apiKeyConfigured && modelConfigured;

  let reason: string | undefined;
  if (!apiKeyConfigured && !modelConfigured) {
    reason = 'GEMINI_API_KEY and GEMINI_MODEL are missing or still set to placeholders in server/.env.';
  } else if (!apiKeyConfigured) {
    reason = 'GEMINI_API_KEY is missing or still set to a placeholder in server/.env.';
  } else if (!modelConfigured) {
    reason = 'GEMINI_MODEL is missing or still set to a placeholder in server/.env.';
  }

  res.status(200).json({
    configured,
    provider: 'Gemini',
    model: modelConfigured ? env.geminiModel : null,
    ...(reason ? { reason } : {}),
  });
}

export async function parseWorkloadController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const parsedRequest = aiParseRequestSchema.safeParse(req.body);
    if (!parsedRequest.success) {
      const descriptionError = parsedRequest.error.issues[0]?.message ?? 'Invalid workload description.';
      res.status(400).json({
        error: {
          code: 'INVALID_REQUEST',
          message: descriptionError,
          fieldErrors: {
            description: descriptionError,
          },
        },
      });
      return;
    }

    const result = await parseWorkloadDescription(parsedRequest.data.description);
    res.status(200).json({
      data: result,
    });
  } catch (error) {
    next(error);
  }
}
