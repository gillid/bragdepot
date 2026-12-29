import { eq, sql } from 'drizzle-orm';
import { inTransaction } from '#libs/db/server/client';
import { entries } from '#libs/db/server/schema';
import {
  lockKeyHash,
  saveKeyHash,
} from '#features/encryption-keys/server/queries';

const BATCH = 500;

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
