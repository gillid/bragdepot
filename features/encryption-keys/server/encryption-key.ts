import { ENCRYPTION_KEY_HEADER } from '#libs/encryption/shared/key-header';
import { createError, type H3Event } from 'h3';
import { track } from '#libs/analytics/server/track';
import {
  hashEncryptionKey,
  readEncryptionKey,
} from '#libs/encryption/server/encryption-key';
import { readEncryptionKeyHash, saveFirstEncryptionKeyHash } from './queries';
import { ensureAccount } from '#features/accounts/server/account';
import { CallerError } from '#features/refusals/server/refusal';

export async function registerEncryptionKey(
  event: H3Event,
  userId: string,
  text: string
) {
  const key = readEncryptionKey(text);
  if (!key) throw createError({ statusCode: 400 });

  // The row is missing when recording the account failed at sign-in.
  await ensureAccount(event, userId);
  if (!(await saveFirstEncryptionKeyHash(userId, hashEncryptionKey(key)))) {
    throw createError({ statusCode: 409, statusMessage: 'Key already set' });
  }
  track(event, 'encryption_key_registered', {}, userId);
}

// Lets a page that lost an answer find out which key the account ended up with.
export async function describeEncryptionKey(
  userId: string,
  text: string | undefined
) {
  const stored = await readEncryptionKeyHash(userId);
  const key = readEncryptionKey(text);

  return {
    exists: Boolean(stored),
    isCurrent: Boolean(stored && key && hashEncryptionKey(key).equals(stored)),
  };
}

export async function openEncryptionKey(
  userId: string,
  text: string | undefined
) {
  // First, so that nobody is asked to send a key that was never set up.
  const stored = await readEncryptionKeyHash(userId);
  if (!stored) {
    throw new CallerError(
      'no_key_set',
      'No encryption key is set up for this account. Set one up on the Connect page of the web app.'
    );
  }
  const key = readEncryptionKey(text);
  if (!key) {
    throw text
      ? new CallerError('malformed_key', 'Malformed encryption key.')
      : new CallerError(
          'missing_key',
          `Missing encryption key. Send it in the ${ENCRYPTION_KEY_HEADER} header.`
        );
  }
  if (!hashEncryptionKey(key).equals(stored)) {
    throw new CallerError('wrong_key', 'Wrong encryption key.');
  }

  return key;
}
