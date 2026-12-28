import { createError, type H3Event } from 'h3';
import { track } from '../analytics/track';
import { hashEncryptionKey, readEncryptionKey } from '../crypto/encryption-key';
import { saveFirstEncryptionKeyHash } from '../db/encryption-keys';
import { ensureAccount } from './accounts';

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
