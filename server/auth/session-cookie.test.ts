import { describe, expect, it } from 'vitest';
import { sessionCookies } from './session-cookie';

describe('sessionCookies', () => {
  it('picks the session and its chunks', () => {
    const names = [
      'sb-abcd-auth-token',
      'sb-127-auth-token.0',
      'sb-abcd-auth-token-code-verifier',
      'bragdepot-color-mode',
    ];

    expect(sessionCookies(names)).toEqual([
      'sb-abcd-auth-token',
      'sb-127-auth-token.0',
    ]);
  });
});
