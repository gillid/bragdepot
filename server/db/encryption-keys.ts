import { and, eq, isNull } from 'drizzle-orm';
import { useDatabase } from './client';
import { users } from './schema';

// False when a key is already set, which only a rotation may change.
export async function saveFirstEncryptionKeyHash(userId: string, hash: Buffer) {
  const saved = await useDatabase()
    .update(users)
    .set({ encryptionKeyHash: hash })
    .where(and(eq(users.id, userId), isNull(users.encryptionKeyHash)))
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
