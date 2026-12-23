import { describe, expect, it } from 'vitest';
import journal from './migrations/meta/_journal.json';

describe('migration journal', () => {
  // Drizzle silently skips a migration that is older than the last applied one.
  it('lists migrations from oldest to newest', () => {
    const times = journal.entries.map((entry) => entry.when);

    expect(times).toEqual(times.toSorted((a, b) => a - b));
  });
});
