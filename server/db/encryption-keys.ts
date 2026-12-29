import { and, eq, isNull, or, sql } from 'drizzle-orm';
import { inTransaction, useDatabase } from './client';
import { entries, users } from './schema';

const BATCH = 500;

type Transaction = Parameters<Parameters<typeof inTransaction>[0]>[0];

// False when another key is set, which only a replacement may change.
export async function saveFirstEncryptionKeyHash(userId: string, hash: Buffer) {
  const saved = await useDatabase()
    .update(users)
    .set({ encryptionKeyHash: hash })
    .where(
      and(
        eq(users.id, userId),
        or(isNull(users.encryptionKeyHash), eq(users.encryptionKeyHash, hash))
      )
    )
    .returning({ id: users.id });

  return saved.length > 0;
}

export async function readEncryptionKeyHash(userId: string) {
  const [row] = await useDatabase()
    .select({ hash: users.encryptionKeyHash })
    .from(users)
    .where(eq(users.id, userId));

  return row?.hash ?? undefined;
}

// Holds off pushes and other replacements until the transaction ends.
async function lockKeyHash(tx: Transaction, userId: string) {
  const [row] = await tx
    .select({ hash: users.encryptionKeyHash })
    .from(users)
    .where(eq(users.id, userId))
    .for('no key update');

  return row?.hash ?? undefined;
}

function saveKeyHash(tx: Transaction, userId: string, hash: Buffer) {
  return tx
    .update(users)
    .set({ encryptionKeyHash: hash })
    .where(eq(users.id, userId));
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

// For a lost key: what it encrypted goes with it. False when no key was set.
// A repeat deletes nothing, as the entries since then open with the new key.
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
