import { readEntries } from './queries';
import { openEntry } from './seal';

export async function readOpenEntries(userId: string, key: Buffer) {
  const rows = await readEntries(userId);

  return rows.map(({ id, payload, createdAt }) => ({
    id,
    ...openEntry(key, { userId, entryId: id }, payload),
    createdAt: createdAt.toISOString(),
  }));
}
