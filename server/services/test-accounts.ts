import type { H3Event } from 'h3';
import { track } from '../analytics/track';
import { deleteAuthUser } from '../auth/admin';
import { createAuthClient } from '../auth/client';
import {
  createSignInToken,
  createTestUser,
  listTestUserIds,
} from '../auth/test-users';
import { recordAccount } from './accounts';

export async function createTestAccount(event: H3Event) {
  const { id, email } = await createTestUser();
  const { error } = await createAuthClient(event).auth.verifyOtp({
    token_hash: await createSignInToken(email),
    type: 'email',
  });
  if (error) throw new Error('Test sign-in failed', { cause: error });
  track(event, 'test_account_created', {});
  await recordAccount(event, id);
}

// All of them, so that no caller ever names an account to delete.
export async function deleteTestAccounts() {
  const ids = await listTestUserIds();
  await Promise.all(ids.map(deleteAuthUser));
}
