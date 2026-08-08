import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import rateLimit from '@fastify/rate-limit';
import Fastify, { type FastifyInstance } from 'fastify';
import type { Env } from './config/env.js';
import { createLogger } from './lib/logger.js';
import { healthRoutes } from './routes/health.js';

export async function buildApp(env: Env): Promise<FastifyInstance> {
  const app = Fastify({
    loggerInstance: createLogger({ level: env.LOG_LEVEL, env: env.NODE_ENV }),
    // Request logging stays on: method/URL/status form part of the audit trail
    // (COMPLIANCE.md §2). Bodies are never logged, and the logger redacts PII
    // field names regardless.
    trustProxy: true,
  });

  await app.register(helmet, {
    contentSecurityPolicy: false, // API serves JSON only; the web app sets its own CSP.
  });

  await app.register(cors, {
    origin: env.CORS_ORIGINS,
    credentials: true,
  });

  // Project.md §6.4 requires rate limiting on AI endpoints for abuse and cost
  // control. Applying a baseline globally now means new routes are covered by
  // default rather than opt-in.
  await app.register(rateLimit, {
    max: 100,
    timeWindow: '1 minute',
  });

  await app.register(healthRoutes);

  return app;
}
