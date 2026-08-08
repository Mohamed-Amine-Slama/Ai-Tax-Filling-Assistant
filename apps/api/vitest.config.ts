import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // Vitest's 5s default is too tight when the repo lives on a Windows-mounted
    // filesystem under WSL (/mnt/c). Measured there: ~9s to import the Fastify
    // plugin graph and ~6s to register it, versus milliseconds on a native
    // filesystem. The cost is module loading, not application logic, so the
    // timeout is raised rather than the setup being worked around.
    testTimeout: 30_000,
    hookTimeout: 30_000,
  },
});
