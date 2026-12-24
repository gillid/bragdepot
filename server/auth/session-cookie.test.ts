import { describe, expect, it } from 'vitest';
import { sessionCookies, withoutUnusableSessions } from './session-cookie';

const encode = (value: unknown) =>
  'base64-' + Buffer.from(JSON.stringify(value)).toString('base64url');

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

describe('withoutUnusableSessions', () => {
  const session = encode({ refresh_token: 'refresh' });

  it('keeps a session, whole or in chunks, and other cookies', () => {
    const cookies = new Map([
      ['sb-a-auth-token', session],
      ['sb-b-auth-token.0', session.slice(0, 12)],
      ['sb-b-auth-token.1', session.slice(12)],
      ['theme', 'dark'],
    ]);

    expect(withoutUnusableSessions(cookies)).toEqual(cookies);
  });

  it.each([encode({ refresh_token: '' }), encode(null), 'base64-%', 'junk'])(
    'drops %s',
    (value) => {
      const cookies = new Map([
        ['sb-a-auth-token', value],
        ['theme', 'dark'],
      ]);

      expect([...withoutUnusableSessions(cookies).keys()]).toEqual(['theme']);
    }
  );
});
