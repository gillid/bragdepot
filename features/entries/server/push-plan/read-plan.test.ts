import { describe, expect, it } from 'vitest';
import { readPlan } from './read-plan';

const planned = (fields: object) => ({
  title: 'Dark mode',
  action: 'Shipped dark mode',
  occurred: '',
  occurredQuote: '',
  ...fields,
});

describe('a model plan', () => {
  it('drops empty fields and says what an entry lacks', () => {
    const entries = readPlan(
      { entries: [planned({ problem: '', result: '  ' })] },
      'shipped dark mode'
    );

    expect(entries).toEqual([
      {
        title: 'Dark mode',
        content: { action: 'Shipped dark mode' },
        lacks: ['problem', 'result', 'date', 'scale'],
      },
    ]);
  });

  it('lacks nothing when every field and a number are there', () => {
    const [entry] = readPlan(
      {
        entries: [
          planned({
            problem: 'Users asked for it',
            result: '150 votes answered',
            occurred: '2026-12-31',
            occurredQuote: 'Yesterday',
          }),
        ],
      },
      'yesterday shipped dark mode'
    );

    expect(entry?.lacks).toEqual([]);
  });

  it('keeps only a date the notes speak of', () => {
    const entries = readPlan(
      {
        entries: [
          planned({ occurred: '2027-01-01' }),
          planned({
            action: 'Fixed a bug',
            occurred: 'not stated',
            occurredQuote: 'not stated',
          }),
        ],
      },
      'shipped dark mode, fixed a bug'
    );

    expect(entries.map(({ content }) => content.occurred)).toEqual([
      undefined,
      undefined,
    ]);
  });

  it('keeps one of two entries that say the same', () => {
    const entries = readPlan(
      { entries: [planned({}), planned({ title: 'Theme' })] },
      'shipped dark mode'
    );

    expect(entries).toHaveLength(1);
  });

  it('refuses an entry without an action', () => {
    expect(() =>
      readPlan({ entries: [planned({ action: ' ' })] }, '')
    ).toThrow();
  });
});
