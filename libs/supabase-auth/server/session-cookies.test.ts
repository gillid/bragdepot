import { describe, expect, it } from 'vitest';
import { clearSessionCookies } from './session-cookies';
import { call } from './testing';

describe('clearSessionCookies', () => {
  it('expires the session, in one piece or in chunks, and nothing else', async () => {
    const { cookies } = await call(
      'sb-auth-auth-token=a; sb-auth-auth-token.0=b; sb-auth-auth-token.1=c; sb-auth-auth-token-code-verifier=d; theme=dark',
      async (event) => clearSessionCookies(event)
    );

    expect(cookies.map((cookie) => cookie.split(';')[0])).toEqual([
      'sb-auth-auth-token=',
      'sb-auth-auth-token.0=',
      'sb-auth-auth-token.1=',
    ]);
  });
});
