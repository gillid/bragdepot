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
import { Refusal } from '#libs/http/server/refusal';
import { discardEntries, reencryptEntries } from './queries';

function parseKey(text: string) {
  const key = readEncryptionKey(text);
  if (!key) throw createError({ statusCode: 400 });

  return key;
}

// Not 401, which would tell the page to log in again.
function refuseWrongKey(event: H3Event, userId: string) {
  track(event, 'encryption_key_replacement_refused', {}, userId);

  return new Refusal('wrong_key', 'Wrong encryption key.', 403);
}

export async function replaceKey(
  event: H3Event,
  userId: string,
  key: string,
  replaces: KeyReplacement
) {
  const next = parseKey(key);
  if ('discardEntries' in replaces) {
    if (!(await discardEntries(userId, hashEncryptionKey(next)))) {
      throw new Refusal('no_key_set', 'No encryption key is set up.', 409);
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
