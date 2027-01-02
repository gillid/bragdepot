import { describe, expect, it } from 'vitest';
import { comparison, type Compared } from './comparison';
import { ran } from './testing';

const compared = (name: string, runs: ReturnType<typeof ran>[]): Compared => ({
  target: { name, model: 'acme/small', provider: name },
  results: [
    {
      testCase: {
        name: 'date: today',
        notes: 'notes',
        expect: { outcome: 'nothing' },
      },
      budgetMs: 5000,
      runs,
    },
  ],
});

const cells = (line = '') => line.split(/\s{2,}/);

describe('a comparison', () => {
  const [header, first, second] = comparison([
    compared('broken', [
      ran({ durationMs: 200, outcome: 'failed', soft: ['failed'] }),
    ]),
    compared('working', [ran({ durationMs: 6000, costUsd: 0.001 })]),
  ]).split('\n');

  it('leaves out a target that did not run', () => {
    const unrun = {
      target: { name: 'unrun', model: 'acme/small', provider: 'unrun' },
      results: [],
    };

    expect(comparison([unrun])).toBe('');
  });

  it('ranks the target that passed more first', () => {
    expect(cells(header)).toEqual([
      'target',
      'pass',
      'red',
      'date',
      'failed',
      'late',
      'median s',
      'max s',
      '$ per 1000',
    ]);
    expect(cells(first)).toEqual([
      'working',
      '1/1',
      '0',
      '1/1',
      '0',
      '1',
      '6.0',
      '6.0',
      '1.000',
    ]);
  });

  it('ranks a target with fewer red flags first, whatever it passed', () => {
    const [, best] = comparison([
      compared('inventive', [
        ran({ durationMs: 100 }),
        ran({ durationMs: 100, red: ['made up "9"'] }),
      ]),
      compared('careful', [
        ran({ durationMs: 100, soft: ['over 5 s'] }),
        ran({ durationMs: 100, soft: ['over 5 s'] }),
      ]),
    ]).split('\n');

    expect(cells(best)[0]).toBe('careful');
  });

  it('gives no speed or price to a target that never answered', () => {
    expect(cells(second)).toEqual([
      'broken',
      '0/1',
      '0',
      '0/1',
      '1',
      '0',
      '-',
      '-',
      '-',
    ]);
  });
});
