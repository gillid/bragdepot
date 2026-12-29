import { and, eq, isNull, or } from 'drizzle-orm';
import { useDatabase } from '#libs/db/server/client';
import { users } from '#libs/db/server/schema';
import type { Transaction } from '#libs/db/server/transaction';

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

// Held until the transaction ends. Pushes share it; a replacement takes it alone.
export async function lockKeyHash(
  tx: Transaction,
  userId: string,
  strength: 'share' | 'no key update'
) {
  const [row] = await tx
    .select({ hash: users.encryptionKeyHash })
    .from(users)
    .where(eq(users.id, userId))
    .for(strength);

  return row?.hash ?? undefined;
}

export function saveKeyHash(tx: Transaction, userId: string, hash: Buffer) {
  return tx
    .update(users)
    .set({ encryptionKeyHash: hash })
    .where(eq(users.id, userId));
}
