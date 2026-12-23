import { sql } from 'drizzle-orm';
import { useDatabase } from './client';

export async function pingDatabase() {
  await useDatabase().execute(sql`select 1`);
}
