import { entryContentSchema, MAX_NOTES_LENGTH } from '#shared/entries/content';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { planPush } from '../ai/plan-push';
import { hashEncryptionKey } from '#libs/encryption/server/encryption-key';
import {
  decryptPayload,
  encryptPayload,
} from '#libs/encryption/server/payload';
import { insertEntries, readEntries } from '../db/entries';
import { insertUsage } from '#features/usage/server/queries';
import { CallerError } from '#features/refusals/server/refusal';
import { openEncryptionKey } from '#features/encryption-keys/server/encryption-key';
import { takeCall, takeWeeklyPush } from '#features/usage/server/limits';

// Only ever adds: overlaps and corrections are resolved when entries are pulled.
export async function pushNotes(
  userId: string,
  keyText: string | undefined,
  notes: string
) {
  await takeCall(userId);
  if (notes.length > MAX_NOTES_LENGTH) {
    throw new CallerError(
      'notes_too_long',
      `Notes are over ${MAX_NOTES_LENGTH} characters.`
    );
  }
  const key = await openEncryptionKey(userId, keyText);
  await takeWeeklyPush(userId);
  const planned = z.array(entryContentSchema).parse(await planPush(notes));
  const added = planned.map((content) => {
    const id = randomUUID();
    const plaintext = JSON.stringify(content);

    return {
      id,
      payload: encryptPayload(key, { userId, entryId: id }, plaintext),
    };
  });
  if (!(await insertEntries(userId, hashEncryptionKey(key), added))) {
    throw new CallerError(
      'wrong_key',
      'The key was replaced during the push. Nothing was saved.'
    );
  }

  return added.length;
}

export async function pullEntries(userId: string, keyText: string | undefined) {
  await takeCall(userId);
  const key = await openEncryptionKey(userId, keyText);
  const rows = await readEntries(userId);
  const found = rows.map(({ id, payload, createdAt }) => {
    const plaintext = decryptPayload(key, { userId, entryId: id }, payload);

    return {
      id,
      ...entryContentSchema.parse(JSON.parse(plaintext)),
      createdAt: createdAt.toISOString(),
    };
  });
  await insertUsage(userId, 'pull');

  return found;
}
