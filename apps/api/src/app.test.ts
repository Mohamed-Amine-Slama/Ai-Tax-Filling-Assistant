import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { buildApp } from './app.js';
import { loadEnv } from './config/env.js';
import type { FastifyInstance } from 'fastify';

const VALID_ENV = {
  NODE_ENV: 'test',
  DATABASE_URL: 'postgres://user:pass@localhost:5432/taxfiling_test',
  ANTHROPIC_API_KEY: 'sk-ant-test',
  S3_BUCKET: 'taxfiling-test',
  S3_KMS_KEY_ID: 'test-key',
  TAX_PARTNER_API_KEY: 'partner-test',
  TAX_PARTNER_ENV: 'sandbox',
  AUTH_PROVIDER_KEY: 'auth-test',
  LOG_LEVEL: 'silent' as const,
} as unknown as NodeJS.ProcessEnv;

let app: FastifyInstance;

describe('loadEnv', () => {
  it('parses a complete environment', () => {
    const env = loadEnv(VALID_ENV);
    expect(env.PORT).toBe(4000);
    expect(env.TAX_PARTNER_ENV).toBe('sandbox');
  });

  it('splits CORS_ORIGINS into a trimmed list', () => {
    const env = loadEnv({ ...VALID_ENV, CORS_ORIGINS: 'http://a.test, http://b.test' });
    expect(env.CORS_ORIGINS).toEqual(['http://a.test', 'http://b.test']);
  });

  it('rejects a missing required secret', () => {
    const { ANTHROPIC_API_KEY: _omitted, ...incomplete } = VALID_ENV;
    expect(() => loadEnv(incomplete as NodeJS.ProcessEnv)).toThrow(/ANTHROPIC_API_KEY/);
  });

  it('never echoes secret values in the validation error', () => {
    expect(() => loadEnv({ ...VALID_ENV, DATABASE_URL: 'hunter2-not-a-url' })).toThrow(
      expect.objectContaining({ message: expect.not.stringContaining('hunter2') }) as Error,
    );
  });

  it('refuses production builds pointed at the partner sandbox', () => {
    expect(() => loadEnv({ ...VALID_ENV, NODE_ENV: 'production' })).toThrow(/never reach the IRS/);
  });

  it('refuses non-production builds pointed at the live partner environment', () => {
    expect(() => loadEnv({ ...VALID_ENV, TAX_PARTNER_ENV: 'production' })).toThrow(
      /never be able to file a real return/,
    );
  });
});

describe('health routes', () => {
  // Built once: plugin registration is the expensive part, and these tests
  // exercise routing, not construction.
  beforeAll(async () => {
    app = await buildApp(loadEnv(VALID_ENV));
    await app.ready();
  });

  afterAll(async () => {
    await app.close();
  });

  it('reports liveness', async () => {
    const res = await app.inject({ method: 'GET', url: '/health' });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({ status: 'ok' });
  });

  it('reports readiness', async () => {
    const res = await app.inject({ method: 'GET', url: '/health/ready' });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toMatchObject({ status: 'ok' });
  });
});
