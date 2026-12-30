import { readEntries } from './queries';
import { openEntry } from './seal';

export async function readOpenEntries(userId: string, key: Buffer) {
  const rows = await readEntries(userId);

  return rows.map(({ id, payload, createdAt, updatedAt }) => ({
    id,
    ...openEntry(key, { userId, entryId: id }, payload),
    createdAt: createdAt.toISOString(),
    // Both start out equal, so only an edit sets them apart.
    ...(updatedAt > createdAt && { editedAt: updatedAt.toISOString() }),
  }));
}
