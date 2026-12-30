import { and, eq, gte, lte, sql } from 'drizzle-orm';
import { inTransaction, useDatabase } from '#libs/db/server/client';
import { entries, usage, users } from '#libs/db/server/schema';
import type { Transaction } from '#libs/db/server/transaction';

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

export async function storedBytes(
  userId: string,
  database: Pick<Transaction, 'select'> = useDatabase()
) {
  const [total] = await database
    .select({
      bytes: sql`coalesce(sum(octet_length(${entries.payload})), 0)`.mapWith(
        Number
      ),
    })
    .from(entries)
    .where(eq(entries.userId, userId));

  return total?.bytes ?? 0;
}

const seconds = (count: number) => sql`make_interval(secs => ${count})`;

// A GCRA in one statement, so that concurrent calls cannot share a slot. False when none is free.
export async function takeBurstSlot(
  userId: string,
  burst: number,
  refillSeconds: number
) {
  const latest = sql`now() + ${seconds((burst - 1) * refillSeconds)}`;
  const taken = await useDatabase()
    .update(users)
    .set({
      rateLimitAt: sql`greatest(${users.rateLimitAt}, now()) + ${seconds(refillSeconds)}`,
    })
    .where(and(eq(users.id, userId), lte(users.rateLimitAt, latest)))
    .returning({ id: users.id });

  return taken.length > 0;
}
