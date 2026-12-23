import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Nuxt's alias, which Vitest does not read from the Nuxt config.
  resolve: {
    alias: { '#shared': fileURLToPath(new URL('./shared', import.meta.url)) },
  },
  test: {
    environment: 'node',
    include: ['{app,server,shared,scripts}/**/*.test.ts'],
    passWithNoTests: true,
  },
});
