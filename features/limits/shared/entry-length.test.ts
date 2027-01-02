import { describe, expect, it } from 'vitest';
import { entryLength, isEntryTooLong } from './entry-length';

describe('entryLength', () => {
  it('counts every field, and an emoji as one character', () => {
    expect(entryLength({ action: 'ab🚀', occurred: '2026' })).toBe(7);
  });

  it.each([
    [1000, false],
    [1001, true],
  ])('takes an entry of %i characters as too long: %s', (length, tooLong) => {
    expect(isEntryTooLong({ action: 'a'.repeat(length) })).toBe(tooLong);
  });
});
