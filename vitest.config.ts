import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

const path = (to: string) => fileURLToPath(new URL(to, import.meta.url));

export default defineConfig({
  // The aliases of the Nuxt config, which Vitest does not read.
  resolve: {
    alias: {
      '#features': path('./features'),
      '#libs': path('./libs'),
      '#shared': path('./shared'),
    },
  },
  test: {
    environment: 'node',
    include: ['{app,features,libs,server,shared,scripts}/**/*.test.ts'],
    passWithNoTests: true,
  },
});
