import { afterAll, beforeAll, describe, it } from 'vitest';
import { requireModelAccess } from '../harness/model-access';
import { saveResults } from '../harness/save-results';
import { readTargets } from '../harness/targets';
import { pushCases } from './cases';
import { comparison, type Compared } from './comparison';
import { runCase } from './run-case';

const compared = readTargets(process.env.EVAL_TARGETS).map(
  (target): Compared => ({ target, results: [] })
);

// Targets run side by side, and each one's calls in turn, so that its speed is its own.
describe.skipIf(!compared.length)('push, side by side', () => {
  beforeAll(requireModelAccess);

  afterAll(() => {
    if (!compared.some(({ results }) => results.length)) return;
    const path = saveResults('compare', compared);
    process.stdout.write(
      `\n${comparison(compared)}\n\nFull results: ${path}\n`
    );
  });

  it.concurrent.each(compared)(
    '$target.name',
    async ({ target: { model, provider, reasoning }, results }) => {
      for (const testCase of pushCases) {
        const choice = { model, providers: [provider], reasoning };
        await runCase(testCase, results, choice);
      }
    }
  );
});
