import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';
import { aliases } from './aliases.config';

const path = (to: string) => fileURLToPath(new URL(to, import.meta.url));

export default defineConfig({
  // Vitest does not read the Nuxt config's aliases.
  resolve: { alias: { ...aliases, '#shared': path('./shared') } },
  test: {
    environment: 'node',
    include: ['{app,features,libs,server,shared,scripts}/**/*.test.ts'],
    passWithNoTests: true,
  },
});
