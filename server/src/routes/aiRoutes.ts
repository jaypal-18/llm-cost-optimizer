import { Router } from 'express';
import {
  getAiStatusController,
  parseWorkloadController,
} from '../controllers/aiController.js';
import { createRateLimiter } from '../middleware/rateLimit.js';

export const aiRouter = Router();

const aiParseLimiter = createRateLimiter({
  windowMs: 60_000,
  maxRequests: 20,
});

aiRouter.get('/ai/status', getAiStatusController);
aiRouter.post('/ai/parse', aiParseLimiter, parseWorkloadController);
