import { describe, expect, it } from 'vitest';
import type { PushCase, Saved } from './case';
import type { PushRun } from './run-push';
import { score } from './score';

const BUDGET_MS = 5000;

const saved = (expected: Partial<Saved>): PushCase => ({
  name: 'case',
  notes: 'a'.repeat(100),
  expect: { outcome: 'saved', entries: [1, 1], ...expected },
});

const ran = (run: Partial<PushRun>): PushRun => ({
  outcome: 'saved',
  entries: [{ action: 'Fixed the leak', result: 'Down 30%' }],
  durationMs: 1000,
  calls: [],
  ...run,
});

const dated = (occurred: string | undefined) =>
  ran({ entries: [{ action: 'Fixed the leak', occurred }] });

describe('a push score', () => {
  it('has nothing against the expected entry', () => {
    expect(score(saved({ keep: ['30'] }), ran({}), BUDGET_MS)).toEqual({
      problems: [],
      missed: [],
      sizeChange: -0.78,
    });
  });

  it('names a wrong outcome and a slow answer', () => {
    const run = ran({
      outcome: 'failed',
      reason: 'TimeoutError',
      entries: [],
      durationMs: 6000,
    });

    expect(score(saved({}), run, BUDGET_MS).problems).toEqual([
      'failed (TimeoutError), wanted saved',
      'over 5 s',
    ]);
  });

  it('counts entries against the range', () => {
    const entries = [{ action: 'One' }, { action: 'Two' }];

    expect(score(saved({}), ran({ entries }), BUDGET_MS).problems).toEqual([
      '2 entries, wanted 1',
    ]);
  });

  it.each([
    ['2027-03-09', '9 March 2027', []],
    ['2027-03-09', '2027-03-10', ['date of "leak": 2027-03-10, wanted ']],
    ['2027-03-09', undefined, ['date of "leak": none, wanted ']],
    [undefined, '2027-03-10', ['date of "leak": 2027-03-10, wanted none']],
    ['last sprint', 'Last sprint', []],
    ['last sprint', '2027-W09', ['date of "leak": 2027-W09, wanted ']],
  ])('checks a date wanted as %s, got %s', (wanted, got, problems) => {
    const testCase = saved({
      achievements: [{ about: 'leak', occurred: wanted }],
    });

    expect(score(testCase, dated(got), BUDGET_MS).problems).toEqual(
      problems.map((problem) => expect.stringContaining(problem))
    );
  });

  it('fails on a field that the notes say nothing about', () => {
    const testCase = saved({
      achievements: [{ about: 'leak', unstated: ['problem', 'result'] }],
    });

    expect(score(testCase, ran({}), BUDGET_MS).problems).toEqual([
      'padded result of "leak"',
    ]);
  });

  it('fails on what was made up, and only reports what was missed', () => {
    const testCase = saved({
      achievements: [{ about: 'passkey' }],
      keep: ['Acme'],
      never: ['30%'],
    });

    expect(score(testCase, ran({}), BUDGET_MS)).toMatchObject({
      problems: ['made up "30%"'],
      missed: ['passkey', 'Acme'],
    });
  });

  it('wants nothing saved from notes that hold nothing', () => {
    const testCase: PushCase = {
      name: 'case',
      notes: 'asdf',
      expect: { outcome: 'nothing' },
    };

    expect(score(testCase, ran({}), BUDGET_MS).problems).toEqual([
      'saved, wanted nothing',
    ]);
  });
});
