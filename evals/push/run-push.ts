import type { EntryContent } from '#features/entries/shared/content';
import type { StepOptions } from '#features/entries/server/push-plan/draft';
import { planPush } from '#features/entries/server/push-plan/plan-push';
import { entryLength } from '#features/limits/shared/entry-length';
import {
  MAX_ENTRY_LENGTH,
  MAX_NOTES_LENGTH,
} from '#features/limits/shared/limits';
import { isRateLimited, type ModelCall } from '#libs/ai/server/model-call';
import { retryRateLimited } from '../harness/retry';
import type { PushCase } from './case';

// Far past any budget, so that a slow answer is measured and not cut off.
const MEASURING_TIMEOUT_MS = 60_000;
const DEFAULT_TODAY = '2027-03-10T12:00:00Z';

export interface PushRun {
  outcome: 'saved' | 'nothing' | 'refused' | 'failed';
  // Why it was refused or failed.
  reason?: string;
  entries: EntryContent[];
  durationMs: number;
  calls: ModelCall[];
}

const unasked = { entries: [], durationMs: 0, calls: [] };

// Left out, each is what a push uses.
export type ModelChoice = Pick<
  StepOptions,
  'model' | 'providers' | 'reasoning'
>;

// What a push would do with the notes, without an account, a key or a database.
export async function runPush(
  { notes, today = DEFAULT_TODAY, beyondLimit }: PushCase,
  choice: ModelChoice = {}
): Promise<PushRun> {
  if (!beyondLimit && [...notes].length > MAX_NOTES_LENGTH) {
    return { ...unasked, outcome: 'refused', reason: 'notes_too_long' };
  }

  return retryRateLimited(async () => {
    const calls: ModelCall[] = [];
    const started = Date.now();
    const measured = () => ({ durationMs: Date.now() - started, calls });

    try {
      const planned = await planPush(notes, {
        ...choice,
        today: new Date(today),
        timeoutMs: MEASURING_TIMEOUT_MS,
        onCall: (call) => calls.push(call),
      });
      const entries = planned.map(({ content }) => content);
      if (entries.some((entry) => entryLength(entry) > MAX_ENTRY_LENGTH)) {
        const reason = 'model_entry_too_long';

        return { ...measured(), outcome: 'refused', reason, entries };
      }
      const outcome = entries.length ? 'saved' : 'nothing';

      return { ...measured(), outcome, entries };
    } catch (error) {
      if (isRateLimited(error)) throw error;
      const reason = error instanceof Error ? error.name : 'Unknown';

      return { ...measured(), outcome: 'failed', reason, entries: [] };
    }
  });
}
