import { createHmac } from 'node:crypto';
import { useAccountHashEnv } from '#libs/env/server/account-hash';
import { findGithubId } from './queries';

// The same for a GitHub account however often it signs up. Keyed, as GitHub ids can be guessed.
export async function accountHash(userId: string) {
  const githubId = await findGithubId(userId);
  // Only test accounts have no GitHub identity.
  const subject = githubId ? `github:${githubId}` : `user:${userId}`;

  return createHmac('sha256', useAccountHashEnv().ACCOUNT_HASH_SECRET)
    .update(subject)
    .digest();
}
