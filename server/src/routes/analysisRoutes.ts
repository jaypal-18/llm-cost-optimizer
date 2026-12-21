import { Router } from 'express';
import {
  calculateAnalysisController,
  getPricingCatalogueController,
} from '../controllers/analysisController.js';
import { createRateLimiter } from '../middleware/rateLimit.js';

export const analysisRouter = Router();

const analysisLimiter = createRateLimiter({
  windowMs: 60_000,
  maxRequests: 60,
  message: 'Too many cost analysis requests. Please wait a moment before trying again.',
});

analysisRouter.get('/pricing/catalogue', getPricingCatalogueController);
analysisRouter.post('/analysis/calculate', analysisLimiter, calculateAnalysisController);
