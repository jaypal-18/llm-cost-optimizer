import cors, { type CorsOptions } from 'cors';
import express, { type Express } from 'express';
import { env } from './config/env.js';
import { AppError, errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { aiRouter } from './routes/aiRoutes.js';
import { analysisRouter } from './routes/analysisRoutes.js';
import { healthRouter } from './routes/healthRoutes.js';
import { workloadRouter } from './routes/workloadRoutes.js';

export function createApp(): Express {
  const app = express();

  app.disable('x-powered-by');

  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    next();
  });

  const corsOptions: CorsOptions = {
    origin(origin, callback) {
      // Allow non-browser requests (e.g., curl or server-to-server health checks) with no Origin header.
      if (!origin) {
        callback(null, true);
        return;
      }

      if (env.allowedOrigins.includes(origin)) {
        callback(null, true);
        return;
      }

      callback(new AppError('Origin is not allowed by CORS policy.', 403, 'CORS_FORBIDDEN'));
    },
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  };

  app.use(cors(corsOptions));
  app.use(express.json({ limit: env.jsonBodyLimit }));
  app.use(express.urlencoded({ extended: true, limit: env.jsonBodyLimit }));

  app.use('/api', healthRouter);
  app.use('/api', aiRouter);
  app.use('/api', workloadRouter);
  app.use('/api', analysisRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
