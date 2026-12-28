import { entryContentSchema, type EntryContent } from '#shared/entries/content';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { planPush } from '../ai/plan-push';
import { decryptPayload, encryptPayload } from '../crypto/payload';
import {
  insertEntries,
  insertEntriesWithinWeek,
  readEntries,
} from '../db/entries';
import { openEncryptionKey } from './encryption-key';
import { takeCall, WEEKLY_PUSHES, weeklyLimitReached } from './limits';

function seal(userId: string, key: Buffer, contents: EntryContent[]) {
  return contents.map((content) => {
    const id = randomUUID();
    const plaintext = JSON.stringify(content);

    return {
      id,
      payload: encryptPayload(key, { userId, entryId: id }, plaintext),
    };
  });
}

// Outside the limits, for seeding test accounts.
export async function addEntries(
  userId: string,
  key: Buffer,
  contents: EntryContent[],
  createdAt?: Date
) {
  const added = seal(userId, key, contents);
  await insertEntries(
    userId,
    added.map((entry) => ({ ...entry, createdAt }))
  );
}

// Only ever adds: overlaps and corrections are resolved when entries are pulled.
export async function pushNotes(
  userId: string,
  keyText: string | undefined,
  notes: string
) {
  await takeCall(userId);
  const key = await openEncryptionKey(userId, keyText);
  const planned = z.array(entryContentSchema).parse(await planPush(notes));
  const added = seal(userId, key, planned);
  if (!(await insertEntriesWithinWeek(userId, added, WEEKLY_PUSHES))) {
    throw weeklyLimitReached();
  }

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
