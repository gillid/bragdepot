import { asc, eq } from 'drizzle-orm';
import { useDatabase } from './client';
import { entries } from './schema';

export function readEntries(userId: string) {
  return useDatabase()
    .select({
      id: entries.id,
      payload: entries.payload,
      createdAt: entries.createdAt,
    })
    .from(entries)
    .where(eq(entries.userId, userId))
    .orderBy(asc(entries.createdAt));
}

export async function insertEntries(
  userId: string,
  added: { id: string; payload: Buffer }[]
) {
  if (added.length === 0) return;

  await useDatabase()
    .insert(entries)
    .values(added.map((entry) => ({ ...entry, userId })));
}
