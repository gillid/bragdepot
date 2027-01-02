import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';
import { aliases } from '../aliases.config';
import { readCount } from './harness/count';

// On demand only: evals ask real models, which costs money and answers differently each time.
export default defineConfig({
  root: fileURLToPath(new URL('..', import.meta.url)),
  resolve: { alias: aliases },
  test: {
    environment: 'node',
    include: ['evals/**/*.eval.ts'],
    // One case asks the model several times, each answer allowed a minute.
    testTimeout: 300_000,
    fileParallelism: false,
    maxConcurrency: readCount(process.env.EVAL_CONCURRENCY, 5),
  },
});
