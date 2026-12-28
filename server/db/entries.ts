import { and, asc, eq, gte, sql } from 'drizzle-orm';
import { useDatabase } from './client';
import { entries, users } from './schema';

interface AddedEntry {
  id: string;
  payload: Buffer;
  createdAt?: Date;
}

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

export async function insertEntries(userId: string, added: AddedEntry[]) {
  if (added.length === 0) return;

  await useDatabase()
    .insert(entries)
    .values(added.map((entry) => ({ ...entry, userId })));
}

// False when the week, which starts on Monday at 00:00 UTC, is already full.
export function insertEntriesWithinWeek(
  userId: string,
  added: AddedEntry[],
  weeklyLimit: number
) {
  if (added.length === 0) return Promise.resolve(true);

  return useDatabase().transaction(async (tx) => {
    // Locked, so that pushes sent together are counted one after another.
    await tx
      .select({ id: users.id })
      .from(users)
      .where(eq(users.id, userId))
      .for('no key update');
    const thisWeek = await tx.$count(
      entries,
      and(
        eq(entries.userId, userId),
        gte(entries.createdAt, sql`date_trunc('week', now(), 'UTC')`)
      )
    );
    if (thisWeek >= weeklyLimit) return false;

    await tx
      .insert(entries)
      .values(added.map((entry) => ({ ...entry, userId })));

    return true;
  });
}
