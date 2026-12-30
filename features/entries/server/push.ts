import { randomUUID } from 'node:crypto';
import { openEncryptionKey } from '#features/encryption-keys/server/encryption-key';
import { Refusal } from '#libs/http/server/refusal';
import {
  requireShortEntry,
  requireStorageLeft,
  storageFull,
  takeCall,
  takeWeeklyPush,
} from '#features/limits/server/limits';
import { hashEncryptionKey } from '#libs/encryption/server/encryption-key';
import { planPush } from './plan-push';
import { insertEntries } from './queries';
import { sealEntry } from './seal';

// Only ever adds: overlaps and corrections are resolved when entries are pulled.
export async function pushNotes(
  userId: string,
  keyText: string | undefined,
  notes: string
) {
  await takeCall(userId);
  requireShortEntry({ action: notes });
  const key = await openEncryptionKey(userId, keyText);
  await requireStorageLeft(userId);
  await takeWeeklyPush(userId);
  const added = (await planPush(notes)).map((content) => {
    const id = randomUUID();

    return { id, payload: sealEntry(key, { userId, entryId: id }, content) };
  });
  const saved = await insertEntries(userId, hashEncryptionKey(key), added);
  if (saved === 'storage_full') throw storageFull();
  if (saved === 'wrong_key') {
    throw new Refusal(
      'wrong_key',
      'The key was replaced during the push. Nothing was saved.',
      403
    );
  }

  return added.length;
}
