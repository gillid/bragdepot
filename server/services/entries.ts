import { entryContentSchema, type EntryContent } from '#shared/entries/content';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { planPush } from '../ai/plan-push';
import { decryptPayload, encryptPayload } from '../crypto/payload';
import { insertEntries, readEntries } from '../db/entries';
import { openEncryptionKey } from './encryption-key';
import { checkWeeklyPushes, takeCall } from './limits';

export async function addEntries(
  userId: string,
  key: Buffer,
  contents: EntryContent[]
) {
  const added = contents.map((content) => {
    const id = randomUUID();
    const plaintext = JSON.stringify(content);

    return {
      id,
      payload: encryptPayload(key, { userId, entryId: id }, plaintext),
    };
  });
  await insertEntries(userId, added);
}

// Only ever adds: overlaps and corrections are resolved when entries are pulled.
export async function pushNotes(
  userId: string,
  keyText: string | undefined,
  notes: string
) {
  await takeCall(userId);
  const key = await openEncryptionKey(userId, keyText);
  await checkWeeklyPushes(userId);
  const planned = z.array(entryContentSchema).parse(await planPush(notes));
  await addEntries(userId, key, planned);

  return planned.length;
}

export async function pullEntries(userId: string, keyText: string | undefined) {
  await takeCall(userId);
  const key = await openEncryptionKey(userId, keyText);
  const rows = await readEntries(userId);

  return rows.map(({ id, payload, createdAt }) => {
    const plaintext = decryptPayload(key, { userId, entryId: id }, payload);

    return {
      id,
      ...entryContentSchema.parse(JSON.parse(plaintext)),
      createdAt: createdAt.toISOString(),
    };
  });
}
