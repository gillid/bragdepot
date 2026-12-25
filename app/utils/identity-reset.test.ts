import { describe, expect, it } from 'vitest';
import { needsIdentityReset } from './identity-reset';

describe('needsIdentityReset', () => {
  it.each([
    ['a logout', undefined, 'account', 'account'],
    ['a switch of accounts', 'other', 'account', 'account'],
    [
      'a session that ended before the page loaded',
      undefined,
      undefined,
      'account',
    ],
    ['another account signing in unnoticed', 'other', undefined, 'account'],
  ])('is true after %s', (_, userId, previous, stored) => {
    expect(needsIdentityReset(userId, previous, stored)).toBe(true);
  });

  it.each([
    ['an anonymous visitor', undefined, undefined],
    ['a signed-in page load', 'account', 'account'],
    ['a first sign-in', 'account', undefined],
  ])('is false for %s', (_, userId, stored) => {
    expect(needsIdentityReset(userId, undefined, stored)).toBe(false);
  });
});
