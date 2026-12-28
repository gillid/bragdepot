import { takeBurstSlot } from '../db/limits';
import { insertUsageWithinWeek } from '../db/usage';
import { CallerError } from './caller-error';

const BURST = 10;
const REFILL_SECONDS = 6;
const WEEKLY_PUSHES = 200;

export async function takeCall(userId: string) {
  if (!(await takeBurstSlot(userId, BURST, REFILL_SECONDS))) {
    throw new CallerError(
      'burst_limit',
      'Too many calls. Try again in a few seconds.'
    );
  }
}

// Taken before the push does any work, so that a full week costs nothing.
export async function takeWeeklyPush(userId: string) {
  if (!(await insertUsageWithinWeek(userId, 'push', WEEKLY_PUSHES))) {
    throw new CallerError(
      'weekly_limit',
      `Weekly limit of ${WEEKLY_PUSHES} pushes reached. It resets on Monday at 00:00 UTC.`
    );
  }
}
