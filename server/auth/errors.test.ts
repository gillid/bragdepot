import { describe, expect, it } from 'vitest';
import { isUnexpectedAuthError } from './errors';

describe('isUnexpectedAuthError', () => {
  it.each([
    { name: 'AuthSessionMissingError' },
    { name: 'AuthApiError', code: 'refresh_token_not_found' },
  ])('ignores %o', (error) => {
    expect(isUnexpectedAuthError(error)).toBe(false);
  });

  it.each([
    { name: 'AuthRetryableFetchError' },
    { name: 'AuthApiError', code: 'validation_failed' },
  ])('reports %o', (error) => {
    expect(isUnexpectedAuthError(error)).toBe(true);
  });
});
