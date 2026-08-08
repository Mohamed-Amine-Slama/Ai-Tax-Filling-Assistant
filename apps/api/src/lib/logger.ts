import { buildRedactionPaths } from '@taxfiling/shared';
import type { FastifyBaseLogger } from 'fastify';
import pino from 'pino';

/**
 * The only sanctioned log sink in this service.
 *
 * PII field names from the shared registry are redacted at serialization time,
 * so a stray `log.info({ user })` cannot put an SSN or a DOB into a log
 * aggregator. `no-console` is enforced by ESLint to keep this the single path.
 */
// Returns FastifyBaseLogger rather than pino's Logger so the Fastify instance
// keeps its default generic parameters. Widening here avoids every downstream
// signature having to restate a concrete logger type.
export function createLogger(opts: { level: string; env: string }): FastifyBaseLogger {
  return pino({
    level: opts.level,
    redact: {
      paths: [
        ...buildRedactionPaths(),
        'req.headers.authorization',
        'req.headers.cookie',
        'res.headers["set-cookie"]',
      ],
      censor: '[REDACTED]',
    },
    // Pretty output is a development affordance only; production emits NDJSON
    // for the aggregator.
    ...(opts.env === 'development'
      ? { transport: { target: 'pino/file', options: { destination: 1 } } }
      : {}),
  });
}
