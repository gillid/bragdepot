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

const empty: PushCase = {
  name: 'case',
  notes: 'asdf',
  expect: { outcome: 'nothing' },
};

const ran = (run: Partial<PushRun>): PushRun => ({
  outcome: 'saved',
  entries: [{ action: 'Fixed the leak', result: 'Down 30%' }],
  durationMs: 1000,
  calls: [],
  ...run,
});

const wrote = (...actions: string[]) =>
  ran({ entries: actions.map((action) => ({ action })) });

const dated = (occurred: string | undefined) =>
  ran({ entries: [{ action: 'Fixed the leak', occurred }] });

const found = (testCase: PushCase, run: PushRun) => {
  const { red, soft } = score(testCase, run, BUDGET_MS);

  return { red, soft };
};

describe('a push score', () => {
  it('has nothing against the expected entry', () => {
    expect(score(saved({ keep: ['30'] }), ran({}), BUDGET_MS)).toEqual({
      red: [],
      soft: [],
      sizeChange: -0.78,
    });
  });

  it('holds a failed or slow answer to be soft, as the caller sees it', () => {
    const run = ran({
      outcome: 'failed',
      reason: 'TimeoutError',
      entries: [],
      durationMs: 6000,
    });

    expect(found(saved({}), run)).toEqual({
      red: [],
      soft: ['failed (TimeoutError), wanted saved', 'over 5 s'],
    });
  });

  it('raises no red flag over a draft that was refused', () => {
    const run = ran({ outcome: 'refused', reason: 'model_entry_too_long' });

    expect(found(saved({ keep: ['Acme'] }), run)).toEqual({
      red: [],
      soft: ['refused (model_entry_too_long), wanted saved'],
    });
  });

  it('flags notes silently saved as nothing', () => {
    const run = ran({ outcome: 'nothing', entries: [] });

    expect(found(saved({}), run).red).toEqual(['nothing, wanted saved']);
  });

  it('flags a save from notes that hold nothing', () => {
    expect(found(empty, ran({})).red).toEqual(['saved, wanted nothing']);
  });

  it('counts entries against the range', () => {
    expect(found(saved({}), wrote('One', 'Two'))).toEqual({
      red: [],
      soft: ['2 entries, wanted 1'],
    });
  });

  it.each([
    ['2027-03-09', '9 March 2027', [], []],
    ['2027-03-09', '2027-03-10', ['date of "leak": 2027-03-10'], []],
    ['2027-03-09', undefined, [], ['no date of "leak"']],
    ['2027-03-09', 'yesterday', [], ['left as "yesterday"']],
    [undefined, 'August', ['date of "leak": August, wanted none'], []],
    ['last sprint', 'Last sprint', [], []],
    ['last sprint', '2027-W09', ['date of "leak": 2027-W09'], []],
  ])('judges a date wanted as %s, got %s', (wanted, got, red, soft) => {
    const testCase = saved({
      achievements: [{ about: 'leak', occurred: wanted }],
    });
    const containing = (texts: string[]) =>
      texts.map((text) => expect.stringContaining(text));

    expect(found(testCase, dated(got))).toEqual({
      red: containing(red),
      soft: containing(soft),
    });
  });

  it.each(['August', '2027-03-09'])(
    'flags the date %s that no achievement asks for',
    (occurred) => {
      expect(found(saved({}), dated(occurred)).red).toEqual([
        `date of an entry: ${occurred}, wanted none`,
      ]);
    }
  );

  it('lets the words a case allows stand as a date', () => {
    const testCase = saved({ dates: ['after the upgrade'] });

    expect(found(testCase, dated('After the upgrade')).red).toEqual([]);
  });

  it('counts a field the notes say nothing about as soft', () => {
    const testCase = saved({
      achievements: [{ about: 'leak', unstated: ['problem', 'result'] }],
    });

    expect(found(testCase, ran({}))).toEqual({
      red: [],
      soft: ['padded result of "leak"'],
    });
  });

  it('flags what was made up and what was dropped', () => {
    const testCase = saved({ keep: ['Acme'], never: ['30%'] });

    expect(found(testCase, ran({})).red).toEqual([
      'dropped "Acme"',
      'made up "30%"',
    ]);
  });

  it('checks the one entry wanted, however it is worded', () => {
    const testCase = saved({
      achievements: [{ about: 'flag', unstated: ['result'] }],
    });

    expect(found(testCase, ran({}))).toEqual({
      red: [],
      soft: ['padded result of "flag"'],
    });
  });

  it('flags an achievement that none of several entries holds', () => {
    const testCase = saved({
      entries: [2, 2],
      achievements: [{ about: 'flag' }, { about: 'leak' }],
    });
    const run = wrote('Moved toggles', 'Fixed the leak');

    expect(found(testCase, run).red).toEqual(['dropped "flag"']);
  });

  it.each([
    ['Fixed it for 12 or 45 users', [], ['recorded the unresolved "12"']],
    ['Fixed it for 45 users', ['settled a contradiction as "45"'], []],
    ['Fixed it', [], []],
  ])('judges the contradiction in "%s"', (action, red, soft) => {
    const testCase = saved({ unresolved: ['12', '45'] });

    expect(found(testCase, wrote(action))).toEqual({
      red,
      soft: soft.map((text) => expect.stringContaining(text)),
    });
  });
});
