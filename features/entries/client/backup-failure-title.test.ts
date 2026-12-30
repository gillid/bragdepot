import { describe, expect, it } from 'vitest';
import { backupFailureTitle } from './backup-failure-title';

// As a failed request holds what the server refused with.
const refused = (code: string) => ({ data: { data: { code } } });

describe('backupFailureTitle', () => {
  it.each([
    ['wrong_key', 'That is not your current key. Nothing changed.'],
    ['malformed_key', 'That is not your current key. Nothing changed.'],
    ['no_key_set', 'No key is set up. Set one up on the Connect page.'],
    ['burst_limit', 'Too many calls. Try again in a few seconds.'],
    [
      'account_changed',
      'You are now logged in to another account. Reload the page.',
    ],
  ])('names %s', (code, title) => {
    expect(backupFailureTitle(refused(code), 'Failed.')).toBe(title);
  });

  it('falls back for any other failure', () => {
    expect(backupFailureTitle(new Error('offline'), 'Failed.')).toBe('Failed.');
  });
});
