import { randomUUID } from 'node:crypto';
import { openEncryptionKey } from '#features/encryption-keys/server/encryption-key';
import { Refusal } from '#libs/http/server/refusal';
import {
  requireShortNotes,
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
  requireShortNotes(notes);
  const key = await openEncryptionKey(userId, keyText);
  await takeWeeklyPush(userId);
  const added = (await planPush(notes)).map((content) => {
    const id = randomUUID();

    return { id, payload: sealEntry(key, { userId, entryId: id }, content) };
  });
  if (!(await insertEntries(userId, hashEncryptionKey(key), added))) {
    throw new Refusal(
      'wrong_key',
      'The key was replaced during the push. Nothing was saved.',
      403
    );
  }

  return added.length;
}
