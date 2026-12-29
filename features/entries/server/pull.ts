import { openEncryptionKey } from '#features/encryption-keys/server/encryption-key';
import { takeCall } from '#features/usage/server/limits';
import { insertUsage } from '#features/usage/server/queries';
import { readEntries } from './queries';
import { openEntry } from './seal';

export async function pullEntries(userId: string, keyText: string | undefined) {
  await takeCall(userId);
  const key = await openEncryptionKey(userId, keyText);
  const rows = await readEntries(userId);
  const found = rows.map(({ id, payload, createdAt }) => ({
    id,
    ...openEntry(key, { userId, entryId: id }, payload),
    createdAt: createdAt.toISOString(),
  }));
  await insertUsage(userId, 'pull');

  return found;
}
