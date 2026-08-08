import type { FastifyInstance } from 'fastify';

/**
 * Liveness and readiness probes.
 *
 * Deliberately unauthenticated and deliberately free of build/version detail:
 * these endpoints are reachable from the load balancer and should not
 * fingerprint the deployment.
 */
export async function healthRoutes(app: FastifyInstance): Promise<void> {
  app.get('/health', async () => ({ status: 'ok' as const }));

  app.get('/health/ready', async () => {
    // Phase 1 extends this with a Postgres ping and a Redis ping. Until those
    // clients exist, readiness is equivalent to liveness.
    return { status: 'ok' as const, checks: {} };
  });
}
