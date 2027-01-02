import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { PushCase } from './case';
import { runCase } from './run-case';
import type { Result } from './summary';

const noting = (notes: string): PushCase => ({
  name: 'case',
  notes,
  expect: { outcome: 'nothing' },
});

describe('running a case', () => {
  beforeEach(() => {
    vi.stubEnv('AI_STAND_IN', 'true');
    vi.stubEnv('EVAL_REPEATS', '2');
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it.each([
    ['Fixed a leak', 2],
    ['a'.repeat(1001), 1],
  ])('records every run of case %#', async (notes, count) => {
    const results: Result[] = [];

    await runCase(noting(notes), results);

    expect(results).toHaveLength(1);
    expect(results[0]?.budgetMs).toBeGreaterThan(0);
    expect(results[0]?.runs).toHaveLength(count);
  });
});
