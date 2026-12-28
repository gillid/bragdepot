import type { H3Event } from 'h3';
import { track } from '../analytics/track';
import { deleteAuthUser } from '../auth/admin';
import { createAuthClient } from '../auth/client';
import {
  createSignInToken,
  createTestUser,
  listTestUsers,
} from '../auth/test-users';
import { createEncryptionKey } from '../crypto/encryption-key';
import { reportError } from '../utils/report-error';
import { generateAccessToken } from './access-tokens';
import { recordAccount } from './accounts';
import { openEncryptionKey, registerEncryptionKey } from './encryption-key';
import { addEntries } from './entries';

// Longer than any test run, so a sweep cannot take an account that is in use.
const ABANDONED_AFTER_MS = 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

type TestUser = Awaited<ReturnType<typeof listTestUsers>>[number];

async function deleteTestUsers(matches: (user: TestUser) => boolean) {
  const found = (await listTestUsers()).filter(matches);
  await Promise.all(found.map(({ id }) => deleteAuthUser(id)));
}

// Accounts of runs that died before their own cleanup.
async function sweepAbandoned(event: H3Event) {
  const cutoff = Date.now() - ABANDONED_AFTER_MS;
  try {
    await deleteTestUsers(({ createdAt }) => createdAt.getTime() < cutoff);
  } catch (error) {
    reportError(event, error);
  }
}

export async function createTestAccount(event: H3Event, tag: string) {
  await sweepAbandoned(event);

  const { id, email } = await createTestUser(tag);
  track(event, 'test_account_created', {});
  await recordAccount(event, id);

  return { id, email };
}

export async function signInTestAccount(event: H3Event, email: string) {
  const { error } = await createAuthClient(event).auth.verifyOtp({
    token_hash: await createSignInToken(email),
    type: 'email',
  });
  if (error) throw new Error('Test sign-in failed', { cause: error });
}

export async function createTestCredentials(
  event: H3Event,
  userId: string,
  { seedEntries = 0, seedDaysAgo = 0 } = {}
) {
  const token = await generateAccessToken(event, userId, {
    userId,
    replace: false,
  });

  const encryptionKey = createEncryptionKey();
  await registerEncryptionKey(event, userId, encryptionKey);
  const key = await openEncryptionKey(userId, encryptionKey);
  const seeded = Array.from({ length: seedEntries }, () => ({
    action: 'Seeded',
  }));
  const createdAt = new Date(Date.now() - seedDaysAgo * DAY_MS);
  await addEntries(userId, key, seeded, createdAt);

  return { token, encryptionKey };
}

export async function deleteTestAccounts(tag: string) {
  await deleteTestUsers((user) => user.tag === tag);
}
