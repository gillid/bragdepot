import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';
import { aliases } from '../aliases.config';
import { readCount } from './harness/count';

// Here, as the settings below are read before any test runs.
if (existsSync('.env')) process.loadEnvFile('.env');

// On demand only: evals ask real models, which costs money and answers differently each time.
export default defineConfig({
  root: fileURLToPath(new URL('..', import.meta.url)),
  resolve: { alias: aliases },
  test: {
    environment: 'node',
    include: ['evals/**/*.eval.ts'],
    // Each call has its own time limit, and a case or a target makes many.
    testTimeout: 0,
    fileParallelism: false,
    // Cut short, a title cannot be picked by its full name with `-t`.
    taskTitleValueFormatTruncate: 120,
    maxConcurrency: readCount(process.env.EVAL_CONCURRENCY, 5),
  },
});
