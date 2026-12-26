import { useDatabase } from './client';
import { users } from './schema';

// True only for the call that created the row, also when two sign-ins race.
export async function insertUserIfMissing(userId: string) {
  const created = await useDatabase()
    .insert(users)
    .values({ id: userId })
    .onConflictDoNothing({ target: users.id })
    .returning({ id: users.id });

  return created.length > 0;
}
