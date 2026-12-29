import type { KeyReplacement } from '#shared/encryption/replacement';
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
import { discardEntries, reencryptEntries } from '../db/encryption-keys';
import { registerEncryptionKey } from './encryption-key';

export interface KeyChange {
  // The account the page shows.
  userId: string;
  key: string;
  // Absent for a first key.
  replaces?: KeyReplacement;
}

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

export async function saveEncryptionKey(
  event: H3Event,
  userId: string,
  { userId: shownUserId, key, replaces }: KeyChange
) {
  // Another tab may have signed in as someone else since the page loaded.
  if (shownUserId !== userId) {
    throw createError({ statusCode: 409, statusMessage: 'Account changed' });
  }
  if (!replaces) return registerEncryptionKey(event, userId, key);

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
