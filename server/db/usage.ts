import { and, eq, gte, sql } from 'drizzle-orm';
import { inTransaction, useDatabase } from '#libs/db/server/client';
import { usage, users } from '#libs/db/server/schema';

type Operation = (typeof usage.$inferInsert)['operation'];

export async function insertUsage(
  userId: string,
  operation: Operation,
  { count = 1, createdAt }: { count?: number; createdAt?: Date } = {}
) {
  if (count === 0) return;

  await useDatabase()
    .insert(usage)
    .values(
      Array.from({ length: count }, () => ({ userId, operation, createdAt }))
    );
}

// False when the week, which starts on Monday at 00:00 UTC, is already full.
export function insertUsageWithinWeek(
  userId: string,
  operation: Operation,
  weeklyLimit: number
) {
  return inTransaction(async (tx) => {
    // Locked, so that calls made together are counted one after another.
    await tx
      .select({ id: users.id })
      .from(users)
      .where(eq(users.id, userId))
      .for('no key update');
    const thisWeek = await tx.$count(
      usage,
      and(
        eq(usage.userId, userId),
        eq(usage.operation, operation),
        gte(usage.createdAt, sql`date_trunc('week', now(), 'UTC')`)
      )
    );
    if (thisWeek >= weeklyLimit) return false;

    await tx.insert(usage).values({ userId, operation });

    return true;
  });
}
