import { describe, expect, it } from 'vitest';
import { countLacking, findEntries, lackedFields, pageOf } from './entry-list';

const older = {
  id: '1',
  action: 'Fixed a timeout',
  result: 'p95 down 90%',
  createdAt: '2026-03-01T10:00:00.000Z',
};
const newer = {
  id: '2',
  action: 'Shipped billing',
  occurred: '2026-Q2',
  createdAt: '2026-04-01T10:00:00.000Z',
};
const entries = [older, newer];

const ids = (found: { id: string }[]) => found.map(({ id }) => id);

describe('findEntries', () => {
  it('lists the newest first', () => {
    expect(ids(findEntries(entries, { search: '' }))).toEqual(['2', '1']);
  });

  it('keeps one order for entries added at the same time', () => {
    const twin = { ...older, id: '0' };

    expect(ids(findEntries([older, twin], { search: '' }))).toEqual(['0', '1']);
    expect(ids(findEntries([twin, older], { search: '' }))).toEqual(['0', '1']);
  });

  it.each([
    [' TIMEOUT ', ['1']],
    ['p95', ['1']],
    ['q2', ['2']],
    ['nothing', []],
  ])('searches every field for %j', (search, expected) => {
    expect(ids(findEntries(entries, { search }))).toEqual(expected);
  });

  it.each([
    ['problem', ['2', '1']],
    ['result', ['2']],
    ['occurred', ['1']],
  ] as const)('keeps the entries that lack %s', (lacking, expected) => {
    expect(ids(findEntries(entries, { search: '', lacking }))).toEqual(
      expected
    );
  });
});

describe('lackedFields', () => {
  it.each([
    ['June 2025', ['problem', 'result']],
    ['last week', ['problem', 'result', 'occurred']],
    [undefined, ['problem', 'result', 'occurred']],
  ])('counts a date as lacking for %j', (occurred, expected) => {
    expect(lackedFields({ ...newer, occurred })).toEqual(expected);
  });
});

describe('countLacking', () => {
  it('counts the entries lacking a field', () => {
    expect(countLacking(entries, 'problem')).toBe(2);
    expect(countLacking(entries, 'result')).toBe(1);
  });
});

describe('pageOf', () => {
  const many = Array.from({ length: 41 }, (_, index) => ({
    ...older,
    id: String(index),
  }));

  it('cuts pages of twenty', () => {
    expect(pageOf(many, 2).entries).toHaveLength(20);
    expect(pageOf(many, 3).entries).toHaveLength(1);
  });

  it('shows the last page for one past the end', () => {
    expect(pageOf(many.slice(0, 40), 3).page).toBe(2);
    expect(pageOf([], 2)).toEqual({ page: 1, entries: [] });
  });
});
