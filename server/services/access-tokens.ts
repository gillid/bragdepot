import { createError, type H3Event } from 'h3';
import { track } from '#libs/analytics/server/track';
import {
  createAccessToken,
  hashAccessToken,
  readBearerToken,
} from '../auth/access-token';
import {
  readTokenState,
  recordTokenUse,
  saveTokenHash,
} from '../db/access-tokens';
import { ensureAccount } from '#features/accounts/server/account';
import { requireShownAccount } from '#features/accounts/server/require-shown-account';

export function getAccessTokenState(userId: string) {
  return readTokenState(userId);
}

function outOfDate() {
  return createError({ statusCode: 409, statusMessage: 'Page out of date' });
}

// The plaintext is returned here and nowhere else.
export async function generateAccessToken(
  event: H3Event,
  userId: string,
  shown: { userId: string; replace: boolean }
) {
  requireShownAccount(userId, shown.userId);

  // The row is missing when recording the account failed at sign-in.
  await ensureAccount(event, userId);
  const token = createAccessToken();
  const hash = hashAccessToken(token);
  // A page that showed no token must not disconnect the clients of a newer one.
  if (!(await saveTokenHash(userId, hash, shown.replace))) throw outOfDate();
  track(event, 'access_token_generated', { replaced: shown.replace }, userId);

  return token;
}

export async function authenticateAccessToken(
  authorization: string | undefined
) {
  const token = readBearerToken(authorization);

  return token ? recordTokenUse(hashAccessToken(token)) : undefined;
}
