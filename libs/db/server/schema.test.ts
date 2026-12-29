import { drizzle } from 'drizzle-orm/node-postgres';
import { describe, expect, it } from 'vitest';
import { entries } from './schema';

describe('entries', () => {
  // created_at comes from the database clock, so updated_at must too.
  it('stamps an update with the database clock', () => {
    const query = drizzle
      .mock()
      .update(entries)
      .set({ payload: Buffer.from('payload') })
      .toSQL();

    expect(query.sql).toContain('"updated_at" = now()');
  });
});
