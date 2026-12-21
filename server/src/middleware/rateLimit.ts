import type { NextFunction, Request, Response } from 'express';
import { AppError } from './errorHandler.js';

interface RateLimitOptions {
  windowMs: number;
  maxRequests: number;
  message?: string;
}

interface BucketEntry {
  count: number;
  resetAt: number;
}

export function createRateLimiter(options: RateLimitOptions) {
  const buckets = new Map<string, BucketEntry>();

  return (req: Request, _res: Response, next: NextFunction): void => {
    const now = Date.now();
    const key = req.ip || 'unknown';
    const current = buckets.get(key);

    if (!current || current.resetAt <= now) {
      buckets.set(key, {
        count: 1,
        resetAt: now + options.windowMs,
      });

      // Prune expired buckets occasionally to keep memory bounded.
      if (buckets.size > 1000) {
        for (const [entryKey, entry] of buckets) {
          if (entry.resetAt <= now) {
            buckets.delete(entryKey);
          }
        }
      }

      next();
      return;
    }

    if (current.count >= options.maxRequests) {
      next(
        new AppError(
          options.message ?? 'Too many requests. Please wait a moment before trying again.',
          429,
          'RATE_LIMIT_EXCEEDED',
        ),
      );
      return;
    }

    current.count += 1;
    next();
  };
}
