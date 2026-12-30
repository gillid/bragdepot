import { and, asc, eq, sql } from 'drizzle-orm';
import { inTransaction, useDatabase } from '#libs/db/server/client';
import { entries } from '#libs/db/server/schema';
import { hasStorageRoom } from '#features/limits/server/limits';
import {
  lockKeyHash,
  saveKeyHash,
} from '#features/encryption-keys/server/queries';

const BATCH = 500;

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

export function countEntries(userId: string) {
  return useDatabase().$count(entries, eq(entries.userId, userId));
}

// Saves nothing unless the key that encrypted them is still in use and there is room.
export async function insertEntries(
  userId: string,
  keyHash: Buffer,
  added: { id: string; payload: Buffer }[]
) {
  if (added.length === 0) return 'saved';

  return inTransaction(async (tx) => {
    // Alone, so that pushes made together cannot pass the storage limit.
    const stored = await lockKeyHash(tx, userId);
    if (!stored?.equals(keyHash)) return 'wrong_key';
    const bytes = added.reduce((sum, { payload }) => sum + payload.length, 0);
    if (!(await hasStorageRoom(tx, userId, bytes))) return 'storage_full';

    await tx
      .insert(entries)
      .values(added.map((entry) => ({ ...entry, userId })));

    return 'saved';
  });
}

const ownEntry = (userId: string, entryId: string) =>
  and(eq(entries.id, entryId), eq(entries.userId, userId));

// Changes nothing unless the key that encrypted it is still in use and there is room.
export function replaceEntry(
  userId: string,
  keyHash: Buffer,
  { id, payload }: { id: string; payload: Buffer }
) {
  return inTransaction(async (tx) => {
    const stored = await lockKeyHash(tx, userId);
    if (!stored?.equals(keyHash)) return 'wrong_key';
    const [previous] = await tx
      .select({ payload: entries.payload })
      .from(entries)
      .where(ownEntry(userId, id));
    if (!previous) return 'not_found';
    // A shorter entry is always taken, so that a full account can still trim.
    const grown = payload.length - previous.payload.length;
    if (grown > 0 && !(await hasStorageRoom(tx, userId, grown))) {
      return 'storage_full';
    }

    await tx.update(entries).set({ payload }).where(ownEntry(userId, id));

    return 'saved';
  });
}

export async function removeEntry(userId: string, entryId: string) {
  const removed = await useDatabase()
    .delete(entries)
    .where(ownEntry(userId, entryId))
    .returning({ id: entries.id });

  return removed.length > 0;
}

// All or nothing. False, changing nothing, when their key is no longer the one in use.
export function replaceEntries(
  userId: string,
  keyHash: Buffer,
  restored: { id: string; payload: Buffer; createdAt: Date }[]
) {
  return inTransaction(async (tx) => {
    // Alone, so that no push lands between the deletion and the insert.
    const stored = await lockKeyHash(tx, userId);
    if (!stored?.equals(keyHash)) return false;

    await tx.delete(entries).where(eq(entries.userId, userId));
    for (let start = 0; start < restored.length; start += BATCH) {
      await tx.insert(entries).values(
        restored.slice(start, start + BATCH).map((entry) => ({
          ...entry,
          userId,
          updatedAt: entry.createdAt,
        }))
      );
    }

    return true;
  });
}

// All or nothing, and safe to repeat. False when `current` is not the key in use.
export function reencryptEntries(
  userId: string,
  hashes: { current: Buffer; next: Buffer },
  reencrypt: (entry: { id: string; payload: Buffer }) => Buffer
) {
  return inTransaction(async (tx) => {
    const stored = await lockKeyHash(tx, userId);
    if (stored?.equals(hashes.next)) return true;
    if (!stored?.equals(hashes.current)) return false;

    const rows = await tx
      .select({ id: entries.id, payload: entries.payload })
      .from(entries)
      .where(eq(entries.userId, userId));
    for (let start = 0; start < rows.length; start += BATCH) {
      const values = rows
        .slice(start, start + BATCH)
        .map((row) => sql`(${row.id}::uuid, ${reencrypt(row)}::bytea)`);
      // Not the query builder, which would mark every entry as edited.
      await tx.execute(
        sql`update ${entries} set payload = next.payload from (values ${sql.join(values, sql`, `)}) as next(id, payload) where ${entries.id} = next.id and ${entries.userId} = ${userId}`
      );
    }
    await saveKeyHash(tx, userId, hashes.next);

    return true;
  });
}

// For a lost key, with its entries; false if none was set. Safe to repeat.
export function discardEntries(userId: string, nextHash: Buffer) {
  return inTransaction(async (tx) => {
    const stored = await lockKeyHash(tx, userId);
    if (!stored) return false;
    if (stored.equals(nextHash)) return true;

    await tx.delete(entries).where(eq(entries.userId, userId));
    await saveKeyHash(tx, userId, nextHash);

    return true;
  });
}
