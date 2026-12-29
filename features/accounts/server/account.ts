import { createError, type H3Event } from 'h3';
import { track } from '#libs/analytics/server/track';
import { deleteAuthUser } from '#libs/supabase-auth/server/admin';
import { insertUserIfMissing } from './queries';
import { reportError } from '#libs/analytics/server/report-error';
import { endSession } from './session';

// Creating the row is what counts as a sign-up, so every creation goes through here.
export async function ensureAccount(event: H3Event, userId: string) {
  if (await insertUserIfMissing(userId)) {
    track(event, 'signed_up', {}, userId);
  }
}

// A failed write must not block sign-in; the next one tries again.
export async function recordAccount(event: H3Event, userId: string) {
  try {
    await ensureAccount(event, userId);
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
