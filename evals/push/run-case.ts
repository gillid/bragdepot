import { pushTimeoutMs } from '#features/entries/server/push-plan/plan-push';
import { readCount } from '../harness/count';
import type { PushCase } from './case';
import { runPush, type ModelChoice } from './run-push';
import { score } from './score';
import type { Result } from './summary';

// Added to the results before it runs, so that a broken run keeps what it has.
export async function runCase(
  testCase: PushCase,
  results: Result[],
  choice?: ModelChoice
) {
  const repeats = readCount(process.env.EVAL_REPEATS, 3);
  const budgetMs = pushTimeoutMs(testCase.notes);
  const runs: Result['runs'] = [];
  results.push({ testCase, budgetMs, runs });

  for (let repeat = 0; repeat < repeats; repeat++) {
    const run = await runPush(testCase, choice);
    runs.push({ run, score: score(testCase, run, budgetMs) });
    // A refusal before the model would only repeat itself.
    if (run.outcome === 'refused' && !run.calls.length) break;
  }
}
