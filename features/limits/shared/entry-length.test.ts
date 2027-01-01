import { describe, expect, it } from 'vitest';
import { entryLength } from './entry-length';

describe('entryLength', () => {
  it('counts every field, and an emoji as one character', () => {
    expect(entryLength({ action: 'ab🚀', occurred: '2026' })).toBe(7);
  });
});
