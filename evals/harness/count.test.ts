import { describe, expect, it } from 'vitest';
import { readCount } from './count';

describe('readCount', () => {
  it.each([
    [undefined, 3],
    ['', 3],
    ['10', 10],
  ])('reads %j as %i', (value, count) => {
    expect(readCount(value, 3)).toBe(count);
  });

  it.each(['0', '1.5', '3x'])('rejects "%s"', (value) => {
    expect(() => readCount(value, 3)).toThrow();
  });
});
