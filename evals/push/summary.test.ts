import { describe, expect, it } from 'vitest';
import { summary, type Result } from './summary';
import { ran } from './testing';

const results: Result[] = [
  {
    testCase: {
      name: 'date: today',
      notes: 'notes',
      expect: { outcome: 'nothing' },
    },
    budgetMs: 5000,
    runs: [
      ran({ durationMs: 1000, costUsd: 0.002 }),
      ran({ durationMs: 3000, costUsd: 0.004, problems: ['made up "9"'] }),
      ran({ durationMs: 100, outcome: 'failed', problems: ['failed'] }),
    ],
  },
];

describe('a push summary', () => {
  it('totals the passes, and times and prices only what was answered', () => {
    expect(summary(results)).toContain(
      'Passed 1 of 3 runs. Model calls: 3 (1 failed), $0.0060 in all. Answered: $0.003000 each, median 3.0 s.'
    );
  });

  it('leaves a failed run out of the times of a case', () => {
    expect(summary(results)).toContain('3.0-3.0 of 5');
  });

  it('lists each problem with its count', () => {
    expect(summary(results)).toContain('date: today: made up "9" (1x)');
  });
});
