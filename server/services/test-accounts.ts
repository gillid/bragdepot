import { createError, type H3Event } from 'h3';
import { track } from '../analytics/track';
import { deleteAuthUser } from '../auth/admin';
import { createAuthClient } from '../auth/client';
import {
  createSignInToken,
  createTestUser,
  findUser,
  listTestUsers,
} from '../auth/test-users';
import { reportError } from '../utils/report-error';
import { recordAccount } from './accounts';

// Longer than any test run, so a sweep cannot take an account that is in use.
const ABANDONED_AFTER_MS = 60 * 60 * 1000;

async function sweepAbandoned(event: H3Event) {
  try {
    const cutoff = Date.now() - ABANDONED_AFTER_MS;
    const abandoned = (await listTestUsers()).filter(
      ({ createdAt }) => createdAt.getTime() < cutoff
    );
    await Promise.all(abandoned.map(({ id }) => deleteAuthUser(id)));
  } catch (error) {
    reportError(event, error);
  }
}

export async function createTestAccount(event: H3Event) {
  await sweepAbandoned(event);

  const { id, email } = await createTestUser();
  const { error } = await createAuthClient(event).auth.verifyOtp({
    token_hash: await createSignInToken(email),
    type: 'email',
  });
  if (error) throw new Error('Test sign-in failed', { cause: error });
  track(event, 'test_account_created', {});
  await recordAccount(event, id);

  return { userId: id };
}

export async function deleteTestAccount(event: H3Event, userId: string) {
  const user = await findUser(userId);
  if (!user) return;

  if (!user.isTestUser) {
    // Only a holder of the key gets here, so this is a leaked key or a bug.
    track(event, 'test_account_delete_refused', {});
    throw createError({ statusCode: 403 });
  }
  await deleteAuthUser(userId);
}
