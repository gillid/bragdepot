import type { KeyReplacement } from '#features/encryption-keys/shared/replacement';
import { createError, type H3Event } from 'h3';
import { track } from '#libs/analytics/server/track';
import {
  hashEncryptionKey,
  readEncryptionKey,
} from '#libs/encryption/server/encryption-key';
import {
  decryptPayload,
  encryptPayload,
} from '#libs/encryption/server/payload';
import { discardEntries, reencryptEntries } from '../db/entries';

function parseKey(text: string) {
  const key = readEncryptionKey(text);
  if (!key) throw createError({ statusCode: 400 });

  return key;
}

// Not 401, which would tell the page to log in again.
function refuseWrongKey(event: H3Event, userId: string) {
  track(event, 'encryption_key_replacement_refused', {}, userId);

  return createError({ statusCode: 403, statusMessage: 'Wrong key' });
}

// Every entry goes to the new key, or with the old one lost, is deleted.
export async function replaceKey(
  event: H3Event,
  userId: string,
  key: string,
  replaces: KeyReplacement
) {
  const next = parseKey(key);
  if ('discardEntries' in replaces) {
    if (!(await discardEntries(userId, hashEncryptionKey(next)))) {
      throw createError({ statusCode: 409, statusMessage: 'No key set' });
    }
    track(event, 'encryption_key_replaced', { entries: 'discarded' }, userId);
    return;
  }

  // A mistyped current key is a wrong one, not a broken request.
  const current = readEncryptionKey(replaces.currentKey);
  if (!current) throw refuseWrongKey(event, userId);
  const hashes = {
    current: hashEncryptionKey(current),
    next: hashEncryptionKey(next),
  };
  const isReplaced = await reencryptEntries(userId, hashes, (entry) => {
    const owner = { userId, entryId: entry.id };

    return encryptPayload(
      next,
      owner,
      decryptPayload(current, owner, entry.payload)
    );
  });
  if (!isReplaced) throw refuseWrongKey(event, userId);
  track(event, 'encryption_key_replaced', { entries: 'kept' }, userId);
}
