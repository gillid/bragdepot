import { describe, expect, it } from 'vitest';
import { isNotesTooLong } from './notes-length';

describe('isNotesTooLong', () => {
  it.each([
    ['a'.repeat(1000), false],
    ['a'.repeat(1001), true],
    ['🚀'.repeat(1000), false],
  ])('answers for notes of %#', (notes, tooLong) => {
    expect(isNotesTooLong(notes)).toBe(tooLong);
  });
});
