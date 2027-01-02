import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { PushCase } from './case';
import { runPush } from './run-push';

const noting = (notes: string, beyondLimit?: boolean): PushCase => ({
  name: 'case',
  notes,
  beyondLimit,
  expect: { outcome: 'nothing' },
});

// The stand-in writes the notes as one entry, so no model is asked.
describe('a push run', () => {
  beforeEach(() => {
    vi.stubEnv('AI_STAND_IN', 'true');
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it.each([
    ['Fixed a leak', 'saved', 1],
    ['', 'nothing', 0],
  ])('ends "%s" as %s', async (notes, outcome, entries) => {
    const run = await runPush(noting(notes));

    expect(run.outcome).toBe(outcome);
    expect(run.entries).toHaveLength(entries);
  });

  it('refuses long notes before a model is asked', async () => {
    const run = await runPush(noting('a'.repeat(1001)));

    expect(run).toMatchObject({
      outcome: 'refused',
      reason: 'notes_too_long',
      calls: [],
    });
  });

  it('refuses an entry over the limit, from notes let past theirs', async () => {
    const run = await runPush(noting('a'.repeat(1001), true));

    expect(run).toMatchObject({
      outcome: 'refused',
      reason: 'model_entry_too_long',
    });
  });
});
