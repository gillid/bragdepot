import { describe, expect, it } from 'vitest';
import { has } from './words';

describe('has', () => {
  it.each([
    ['ready within 6\u202fminutes', '6 minutes'],
    ['an event\u2011driven service', 'event driven'],
    ['added rate-limiting', 'rate limit'],
    ['CPU fell to 20\u202f%', '20%'],
  ])('finds %j as %j', (text, words) => {
    expect(has(text, words)).toBe(true);
  });

  it.each([
    ['p95 of 240 ms', '24'],
    ['took 1.24 s', '24'],
    ['cut by 30%', '20%'],
  ])('does not find in %j the words %j', (text, words) => {
    expect(has(text, words)).toBe(false);
  });
});
