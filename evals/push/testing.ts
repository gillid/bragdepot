import type { PushRun } from './run-push';
import type { Result } from './summary';

export function ran({
  outcome = 'nothing',
  durationMs,
  costUsd,
  problems = [],
}: {
  outcome?: PushRun['outcome'];
  durationMs: number;
  costUsd?: number;
  problems?: string[];
}): Result['runs'][number] {
  const calls = [{ model: 'acme/small', durationMs, costUsd }];

  return {
    run: { outcome, durationMs, entries: [], calls },
    score: { problems, missed: [] },
  };
}
