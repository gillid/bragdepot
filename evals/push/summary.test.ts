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
      ran({ durationMs: 3000, costUsd: 0.004, red: ['made up "9"'] }),
      ran({ durationMs: 100, outcome: 'failed', soft: ['failed'] }),
    ],
  },
];

describe('a push summary', () => {
  it('totals the passes and red flags, and times and prices what was answered', () => {
    expect(summary(results)).toContain(
      'Passed 1 of 3 runs, 1 with red flags. Model calls: 3 (1 failed), $0.0060 in all. Answered: $0.003000 each, median 2.0 s.'
    );
  });

  it('says nothing of speed or price when no call was answered', () => {
    const failed = ran({ durationMs: 100, outcome: 'failed' });
    const text = summary(results.map((one) => ({ ...one, runs: [failed] })));

    expect(text).not.toContain('Answered');
  });

  it('leaves a failed run out of the times of a case', () => {
    expect(summary(results)).toContain('2.0-3.0 of 5');
  });

  it('lists red flags apart from the rest, each with its count', () => {
    expect(summary(results)).toContain(
      'Red flags:\ndate: today: made up "9" (1x)\n\nSoft:\ndate: today: failed (1x)\n'
    );
  });
});
