import { createError, type H3Event } from 'h3';
import { track } from '../analytics/track';
import { deleteAuthUser } from '../auth/admin';
import { insertUserIfMissing } from '../db/users';
import { reportError } from '../utils/report-error';
import { endSession } from './auth';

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

// The database cascades from the Auth account to everything the user owns.
export async function deleteAccount(
  event: H3Event,
  userId: string,
  shownUserId: string
) {
  // Another tab may have signed in as someone else since the page loaded.
  if (shownUserId !== userId) {
    throw createError({ statusCode: 409, statusMessage: 'Account changed' });
  }

  await deleteAuthUser(userId);
  track(event, 'account_deleted', { $set: { account_deleted: true } }, userId);
  await endSession(event);
}
