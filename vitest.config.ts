import { defineConfig } from 'vitest/config';
import { aliases } from './aliases.config';

export default defineConfig({
  // Vitest does not read the Nuxt config's aliases.
  resolve: { alias: aliases },
  test: {
    environment: 'node',
    include: ['{app,evals,features,libs,server,scripts}/**/*.test.ts'],
    passWithNoTests: true,
  },
});
