import { countEntriesThisWeek, takeBurstSlot } from '../db/limits';
import { CallerError } from './caller-error';

const BURST = 10;
const REFILL_SECONDS = 6;
export const WEEKLY_PUSHES = 200;

export async function takeCall(userId: string) {
  if (!(await takeBurstSlot(userId, BURST, REFILL_SECONDS))) {
    throw new CallerError('Too many calls. Try again in a few seconds.');
  }
}

// Every push adds an entry so far, so the entries of the week are its pushes.
export async function checkWeeklyPushes(userId: string) {
  if ((await countEntriesThisWeek(userId)) >= WEEKLY_PUSHES) {
    throw new CallerError(
      `Weekly limit of ${WEEKLY_PUSHES} pushes reached. It resets on Monday at 00:00 UTC.`
    );
  }
}
