import { z } from 'zod';

/**
 * Environment contract for the API.
 *
 * Parsed once at boot and validated hard: a missing or malformed secret must
 * crash the process at startup, not surface as a runtime failure halfway
 * through a user's return. Every key here has a placeholder in `.env.example`.
 */
const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  HOST: z.string().default('0.0.0.0'),
  // 'silent' is a valid pino level and is what test runs use to keep output
  // clean. It must never be used in production — logs are part of the audit
  // and incident-response story (COMPLIANCE.md §2).
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),

  /** Comma-separated list of origins permitted to call this API. */
  CORS_ORIGINS: z
    .string()
    .default('http://localhost:3000')
    .transform((v) =>
      v
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
    ),

  DATABASE_URL: z.string().url(),

  ANTHROPIC_API_KEY: z.string().min(1),

  S3_BUCKET: z.string().min(1),
  S3_KMS_KEY_ID: z.string().min(1),
  S3_REGION: z.string().default('us-east-1'),

  /**
   * Filing partner (Column Tax / April / Taxfyle). The partner is the system
   * of record for all tax math and submission — see Project.md §0.1 and
   * docs/ADR-001-filing-partner.md.
   */
  TAX_PARTNER_API_KEY: z.string().min(1),
  TAX_PARTNER_ENV: z.enum(['sandbox', 'production']).default('sandbox'),

  AUTH_PROVIDER_KEY: z.string().min(1),

  REDIS_URL: z.string().url().default('redis://localhost:6379'),
});

export type Env = z.infer<typeof envSchema>;

/**
 * Guard against the single most expensive misconfiguration in this system:
 * pointing a non-production build at the partner's live e-file endpoint, or
 * shipping production while still wired to the sandbox.
 */
function assertPartnerEnvMatchesNodeEnv(env: Env): void {
  if (env.NODE_ENV === 'production' && env.TAX_PARTNER_ENV === 'sandbox') {
    throw new Error(
      'Refusing to boot: NODE_ENV=production with TAX_PARTNER_ENV=sandbox. ' +
        'Returns would be submitted to a sandbox and never reach the IRS.',
    );
  }
  if (env.NODE_ENV !== 'production' && env.TAX_PARTNER_ENV === 'production') {
    throw new Error(
      'Refusing to boot: TAX_PARTNER_ENV=production outside a production build. ' +
        'A non-production build must never be able to file a real return.',
    );
  }
}

export function loadEnv(source: NodeJS.ProcessEnv = process.env): Env {
  const parsed = envSchema.safeParse(source);

  if (!parsed.success) {
    // Report which keys failed without echoing their values — the values are
    // secrets, and this message goes to stderr and likely to a log aggregator.
    const issues = parsed.error.issues
      .map((issue) => `  - ${issue.path.join('.') || '(root)'}: ${issue.message}`)
      .join('\n');
    throw new Error(`Invalid environment configuration:\n${issues}\n\nSee .env.example.`);
  }

  assertPartnerEnvMatchesNodeEnv(parsed.data);

  if (parsed.data.NODE_ENV === 'production' && parsed.data.LOG_LEVEL === 'silent') {
    throw new Error(
      'Refusing to boot: LOG_LEVEL=silent in production. Logs are required for ' +
        'audit and incident response.',
    );
  }

  return parsed.data;
}
