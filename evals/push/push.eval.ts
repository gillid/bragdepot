import { afterAll, beforeAll, describe, it } from 'vitest';
import { requireModelAccess } from '../harness/model-access';
import { saveResults } from '../harness/save-results';
import { readTargets } from '../harness/targets';
import { pushCases } from './cases';
import { runCase } from './run-case';
import { summary, type Result } from './summary';

const results: Result[] = [];

describe.skipIf(readTargets(process.env.EVAL_TARGETS).length)('push', () => {
  beforeAll(requireModelAccess);

  afterAll(() => {
    if (!results.length) return;
    const path = saveResults('push', results);
    process.stdout.write(`\n${summary(results)}\n\nFull results: ${path}\n`);
  });

  it.concurrent.each(pushCases)('$name', async (testCase) => {
    await runCase(testCase, results);
  });
});
