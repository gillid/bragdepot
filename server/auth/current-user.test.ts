import { describe, expect, it } from 'vitest';
import { toCurrentUser } from './current-user';

const id = '0b6f6a3e-9f0e-4a55-8d55-3f6f0a1c2b11';

describe('toCurrentUser', () => {
  it('shows the GitHub user name', () => {
    const claims = {
      sub: id,
      email: 'dev@example.com',
      user_metadata: { user_name: 'octocat' },
    };

    expect(toCurrentUser(claims)).toEqual({ id, name: 'octocat' });
  });

  it('falls back to the email', () => {
    expect(toCurrentUser({ sub: id, email: 'dev@example.com' })).toEqual({
      id,
      name: 'dev@example.com',
    });
  });

  it('falls back to a generic label', () => {
    expect(toCurrentUser({ sub: id })).toEqual({ id, name: 'Account' });
  });

  it.each([undefined, {}, { sub: 'not-a-uuid' }])('rejects %o', (claims) => {
    expect(toCurrentUser(claims)).toBeUndefined();
  });
});
