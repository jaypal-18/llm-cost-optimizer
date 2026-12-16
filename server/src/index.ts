import { createApp } from './app.js';
import { env } from './config/env.js';

const app = createApp();

const server = app.listen(env.port, () => {
  console.log(
    `LLM Cost Optimizer API listening on http://localhost:${env.port} (${env.nodeEnv})`,
  );
});

function shutdown(signal: string): void {
  console.log(`Received ${signal}. Shutting down server...`);
  server.close(() => {
    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
