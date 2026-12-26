import type { H3Event } from 'h3';
import { track } from '../analytics/track';
import { insertUserIfMissing } from '../db/users';
import { reportError } from '../utils/report-error';

// A failed write must not block sign-in; the next one tries again.
export async function recordAccount(event: H3Event, userId: string) {
  try {
    if (await insertUserIfMissing(userId)) {
      track(event, 'signed_up', {}, userId);
    }
  } catch (error) {
    reportError(event, error);
  }
}
