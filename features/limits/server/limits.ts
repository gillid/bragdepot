import { Refusal } from '#libs/http/server/refusal';
import {
  BURST_CALLS,
  BURST_REFILL_SECONDS,
  MAX_NOTES_LENGTH,
  WEEKLY_PUSHES,
} from '../shared/limits';
import { insertUsageWithinWeek, takeBurstSlot } from './queries';

export async function takeCall(userId: string) {
  if (!(await takeBurstSlot(userId, BURST_CALLS, BURST_REFILL_SECONDS))) {
    throw new Refusal(
      'burst_limit',
      'Too many calls. Try again in a few seconds.',
      429
    );
  }
}

export function requireShortNotes(notes: string) {
  if (notes.length > MAX_NOTES_LENGTH) {
    throw new Refusal(
      'notes_too_long',
      `Notes are over ${MAX_NOTES_LENGTH} characters.`,
      400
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
