import { and, eq, gt, lt, lte, or, sql, type SQL } from 'drizzle-orm';
import { z } from 'zod';
import { inTransaction, useDatabase } from '#libs/db/server/client';
import { entries, githubAccounts, usage, users } from '#libs/db/server/schema';
import type { Transaction } from '#libs/db/server/transaction';

type Operation = (typeof usage.$inferInsert)['operation'];

type ModelUse = Pick<
  typeof usage.$inferInsert,
  'model' | 'inputTokens' | 'outputTokens' | 'costMicroUsd'
>;

const githubIdentitiesSchema = z.array(z.object({ provider_id: z.string() }));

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

// From Supabase Auth's own table: `user_metadata` also has the id, but the user can edit it.
export async function findGithubId(userId: string) {
  const { rows } = await useDatabase().execute(
    sql`select provider_id from auth.identities where user_id = ${userId} and provider = 'github' order by created_at limit 1`
  );

  return githubIdentitiesSchema.parse(rows)[0]?.provider_id;
}

const weekOf = (time: SQL) => sql`date_trunc('week', ${time}, 'UTC')`;

// One statement counts, so calls made together cannot share a slot. Nothing when the week is full.
export function insertPushWithinWeek(
  userId: string,
  hash: Buffer,
  weeklyLimit: number
) {
  const { weekStart, weeklyPushes } = githubAccounts;

  return inTransaction(async (tx) => {
    const counted = await tx
      .insert(githubAccounts)
      .values({ idHash: hash, weekStart: weekOf(sql`now()`), weeklyPushes: 1 })
      .onConflictDoUpdate({
        target: githubAccounts.idHash,
        set: {
          // Never back, for a call that began just before the week turned.
          weekStart: sql`greatest(${weekStart}, excluded.week_start)`,
          weeklyPushes: sql`case when ${weekStart} < excluded.week_start then 1 else ${weeklyPushes} + 1 end`,
        },
        setWhere: or(
          lt(weekStart, sql`excluded.week_start`),
          lt(weeklyPushes, weeklyLimit)
        ),
      })
      .returning({ idHash: githubAccounts.idHash });
    if (counted.length === 0) return undefined;

    const [row] = await tx
      .insert(usage)
      .values({ userId, operation: 'push' })
      .returning({ id: usage.id });

    return row?.id;
  });
}

// Only of the running week, as an earlier one has no count left to lower.
export async function removePushFromWeek(hash: Buffer) {
  const { idHash, weekStart, weeklyPushes } = githubAccounts;

  await useDatabase()
    .update(githubAccounts)
    .set({ weeklyPushes: sql`${weeklyPushes} - 1` })
    .where(
      and(
        eq(idHash, hash),
        eq(weekStart, weekOf(sql`now()`)),
        gt(weeklyPushes, 0)
      )
    );
}

export async function saveModelUse(
  userId: string,
  usageId: string,
  modelUse: ModelUse
) {
  await useDatabase()
    .update(usage)
    .set(modelUse)
    .where(and(eq(usage.id, usageId), eq(usage.userId, userId)));
}

export async function savePushCount(hash: Buffer, count: number, at: Date) {
  const week = {
    weekStart: weekOf(sql`${at.toISOString()}::timestamptz`),
    weeklyPushes: count,
  };

  await useDatabase()
    .insert(githubAccounts)
    .values({ idHash: hash, ...week })
    .onConflictDoUpdate({ target: githubAccounts.idHash, set: week });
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
