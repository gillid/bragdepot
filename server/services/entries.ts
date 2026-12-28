import { entryContentSchema } from '#shared/entries/content';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { planPush } from '../ai/plan-push';
import { decryptPayload, encryptPayload } from '../crypto/payload';
import { insertEntries, readEntries } from '../db/entries';
import { openEncryptionKey } from './encryption-key';

// Only ever adds: overlaps and corrections are resolved when entries are pulled.
export async function pushNotes(
  userId: string,
  keyText: string | undefined,
  notes: string
) {
  const key = await openEncryptionKey(userId, keyText);
  const planned = z.array(entryContentSchema).parse(await planPush(notes));
  const added = planned.map((content) => {
    const id = randomUUID();
    const plaintext = JSON.stringify(content);

    return {
      id,
      payload: encryptPayload(key, { userId, entryId: id }, plaintext),
    };
  });
  await insertEntries(userId, added);

  return added.length;
}

export async function pullEntries(userId: string, keyText: string | undefined) {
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
