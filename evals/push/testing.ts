import type { PushRun } from './run-push';
import type { Result } from './summary';

export function ran({
  outcome = 'nothing',
  durationMs,
  costUsd,
  red = [],
  soft = [],
}: {
  outcome?: PushRun['outcome'];
  durationMs: number;
  costUsd?: number;
  red?: string[];
  soft?: string[];
}): Result['runs'][number] {
  const calls = [{ model: 'acme/small', durationMs, costUsd }];

  return {
    run: { outcome, durationMs, entries: [], calls },
    score: { red, soft },
  };
}
