import { beforeEach, describe, expect, it, vi } from 'vitest';
import { accountHash } from './account-hash';
import { findGithubId } from './queries';

vi.mock('./queries', () => ({ findGithubId: vi.fn() }));
vi.mock('#libs/env/server/account-hash', () => ({
  useAccountHashEnv: () => ({ ACCOUNT_HASH_SECRET: 'key' }),
}));

const first = '0b6f6a3e-9f0e-4a55-8d55-3f6f0a1c2b11';
const second = '5c1d2e3f-1111-4222-8333-444455556666';

beforeEach(() => {
  vi.resetAllMocks();
});

describe('accountHash', () => {
  it('is the same for one GitHub account under any user id', async () => {
    vi.mocked(findGithubId).mockResolvedValue('1234');

    const hash = await accountHash(first);

    // HMAC-SHA-256 of "github:1234" under "key", from openssl.
    expect(hash.toString('hex')).toBe(
      'e635cee8581cb50761e12f8927d404258148a9b00dbc4e8ee0c8f03b919478b3'
    );
    expect(await accountHash(second)).toEqual(hash);
  });

  it('keeps accounts without a GitHub identity apart', async () => {
    vi.mocked(findGithubId).mockResolvedValue(undefined);

    expect(await accountHash(first)).not.toEqual(await accountHash(second));
  });
});
