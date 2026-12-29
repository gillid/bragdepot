import { and, eq, isNull, sql } from 'drizzle-orm';
import { useDatabase } from '#libs/db/server/client';
import { users } from '#libs/db/server/schema';

export async function readTokenState(userId: string) {
  const [row] = await useDatabase()
    .select({
      hash: users.mcpTokenHash,
      lastUsedAt: users.mcpTokenLastUsedAt,
    })
    .from(users)
    .where(eq(users.id, userId));

  return { exists: Boolean(row?.hash), lastUsedAt: row?.lastUsedAt ?? null };
}

// False when a token exists and replacing it was not asked for.
export async function saveTokenHash(
  userId: string,
  hash: Buffer,
  replace: boolean
) {
  const saved = await useDatabase()
    .update(users)
    .set({ mcpTokenHash: hash, mcpTokenLastUsedAt: null })
    .where(
      and(
        eq(users.id, userId),
        replace ? undefined : isNull(users.mcpTokenHash)
      )
    )
    .returning({ id: users.id });

  return saved.length > 0;
}

// Finds the owner and notes the use at once, so no accepted request goes unrecorded.
export async function recordTokenUse(hash: Buffer) {
  const [owner] = await useDatabase()
    .update(users)
    .set({ mcpTokenLastUsedAt: sql`now()` })
    .where(eq(users.mcpTokenHash, hash))
    .returning({ userId: users.id });

  return owner?.userId;
}
