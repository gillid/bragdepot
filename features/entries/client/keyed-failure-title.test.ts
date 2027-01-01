import { describe, expect, it } from 'vitest';
import { keyedFailureTitle } from './keyed-failure-title';

// As a failed request holds what the server refused with.
const refused = (code: string) => ({ data: { data: { code } } });

describe('keyedFailureTitle', () => {
  it.each([
    ['wrong_key', 'That is not your current key. Nothing changed.'],
    ['malformed_key', 'That is not your current key. Nothing changed.'],
    ['no_key_set', 'No key is set up. Set one up on the Connect page.'],
    ['burst_limit', 'Too many calls. Try again in a few seconds.'],
    ['entry_too_long', 'An entry is over 1000 characters. Nothing changed.'],
    [
      'storage_full',
      'That is over the storage limit of 3 MB. Nothing changed.',
    ],
    ['entry_not_found', 'That entry is no longer there. Reload the page.'],
    [
      'account_changed',
      'You are now logged in to another account. Reload the page.',
    ],
  ])('names %s', (code, title) => {
    expect(keyedFailureTitle(refused(code), 'Failed.')).toBe(title);
  });

  it('falls back for any other failure', () => {
    expect(keyedFailureTitle(new Error('offline'), 'Failed.')).toBe('Failed.');
  });
});
