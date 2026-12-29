import { asc, eq } from 'drizzle-orm';
import { inTransaction, useDatabase } from '#libs/db/server/client';
import { entries, users } from '#libs/db/server/schema';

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

// False, saving nothing, when the key that encrypted them is no longer the one in use.
export async function insertEntries(
  userId: string,
  keyHash: Buffer,
  added: { id: string; payload: Buffer }[]
) {
  if (added.length === 0) return true;

  return inTransaction(async (tx) => {
    // Shared, so that pushes do not wait for each other, only for a key replacement.
    const [owner] = await tx
      .select({ hash: users.encryptionKeyHash })
      .from(users)
      .where(eq(users.id, userId))
      .for('share');
    if (!owner?.hash?.equals(keyHash)) return false;

    await tx
      .insert(entries)
      .values(added.map((entry) => ({ ...entry, userId })));

    return true;
  });
}
