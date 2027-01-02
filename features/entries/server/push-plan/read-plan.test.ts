import { describe, expect, it } from 'vitest';
import { planSchema, readPlan } from './read-plan';

const planned = (fields: object) => ({
  title: 'Dark mode',
  action: 'Shipped dark mode',
  occurred: '',
  occurredQuote: '',
  ...fields,
});

describe('a model plan', () => {
  it('drops empty fields and says what an entry lacks', () => {
    const { entries } = readPlan(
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
    const {
      entries: [entry],
    } = readPlan(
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
    const { entries } = readPlan(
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

  it('finds a quote that the notes break over lines', () => {
    const {
      entries: [entry],
    } = readPlan(
      {
        entries: [
          planned({ occurred: '2026-W52', occurredQuote: 'last week' }),
        ],
      },
      'shipped dark mode last\n  week'
    );

    expect(entry?.content.occurred).toBe('2026-W52');
  });

  it('takes many achievements', () => {
    const many = Array.from({ length: 12 }, () => planned({}));

    expect(planSchema.safeParse({ entries: many }).success).toBe(true);
  });

  it('keeps one of two entries that say the same', () => {
    const { entries } = readPlan(
      { entries: [planned({}), planned({ title: 'Theme' })] },
      'shipped dark mode'
    );

    expect(entries).toHaveLength(1);
  });

  it('skips an entry without an action, and keeps the others', () => {
    const { entries, actionless } = readPlan(
      {
        entries: [
          planned({ action: ' ', result: 'Latency down 40%' }),
          planned({}),
        ],
      },
      'shipped dark mode, latency down 40%'
    );

    expect(entries.map(({ content }) => content)).toEqual([
      { action: 'Shipped dark mode' },
    ]);
    expect(actionless).toBe(1);
  });
});
