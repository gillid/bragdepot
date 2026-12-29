import { and, eq, lte, sql } from 'drizzle-orm';
import { useDatabase } from '#libs/db/server/client';
import { users } from '#libs/db/server/schema';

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
