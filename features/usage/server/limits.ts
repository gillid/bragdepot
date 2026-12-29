import { insertUsageWithinWeek, takeBurstSlot } from './queries';
import { Refusal } from '#libs/http/server/refusal';

const BURST = 10;
const REFILL_SECONDS = 6;
const WEEKLY_PUSHES = 200;

export async function takeCall(userId: string) {
  if (!(await takeBurstSlot(userId, BURST, REFILL_SECONDS))) {
    throw new Refusal(
      'burst_limit',
      'Too many calls. Try again in a few seconds.',
      429
    );
  }
}

// Taken before the push does any work, so that a full week costs nothing.
export async function takeWeeklyPush(userId: string) {
  if (!(await insertUsageWithinWeek(userId, 'push', WEEKLY_PUSHES))) {
    throw new Refusal(
      'weekly_limit',
      `Weekly limit of ${WEEKLY_PUSHES} pushes reached. It resets on Monday at 00:00 UTC.`,
      429
    );
  }
}
