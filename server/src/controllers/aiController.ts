import type { NextFunction, Request, Response } from 'express';
import { env, isOpenAIConfigured } from '../config/env.js';
import { aiParseRequestSchema } from '../schemas/workloadSchema.js';
import { parseWorkloadDescription } from '../services/aiWorkloadService.js';

export function getAiStatusController(_req: Request, res: Response): void {
  const configured = isOpenAIConfigured();
  res.status(200).json({
    configured,
    provider: 'OpenAI',
    model: configured ? env.openAiModel : null,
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
