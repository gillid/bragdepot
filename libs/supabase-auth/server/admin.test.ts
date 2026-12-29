import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { deleteAuthUser } from './admin';
import { stubSupabaseEnvironment, user } from './testing';

function answerWith(status: number, body: object) {
  const fetch = vi.fn<typeof globalThis.fetch>(() =>
    Promise.resolve(
      Response.json(body, {
        status,
        headers: { 'x-supabase-api-version': '2024-01-01' },
      })
    )
  );
  vi.stubGlobal('fetch', fetch);

  return fetch;
}

beforeEach(() => {
  stubSupabaseEnvironment();
  vi.stubEnv('SUPABASE_SECRET_KEY', 'sb_secret_example');
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe('deleteAuthUser', () => {
  it('deletes the user with the secret key', async () => {
    const fetch = answerWith(200, {});

    await deleteAuthUser(user.id);

    // The library looks the user up before it deletes them.
    const [url, init] =
      fetch.mock.calls.find(([, sent]) => sent?.method === 'DELETE') ?? [];
    expect(url).toBe(`http://auth.test/auth/v1/admin/users/${user.id}`);
    expect(new Headers(init?.headers).get('apikey')).toBe('sb_secret_example');
  });

  it('accepts a user who is already gone', async () => {
    answerWith(404, { code: 'user_not_found', message: 'User not found' });

    await expect(deleteAuthUser(user.id)).resolves.toBeUndefined();
  });

  // Only a missing user means the deletion is already done.
  it.each([
    [401, { message: 'Invalid API key' }],
    [404, { message: 'Not found' }],
  ])('fails with its own error after a %i', async (status, body) => {
    answerWith(status, body);

    await expect(deleteAuthUser(user.id)).rejects.toThrow(
      /^Account deletion failed$/
    );
  });

  it('asks Auth nothing without a secret key', async () => {
    vi.stubEnv('SUPABASE_SECRET_KEY', '');
    const fetch = answerWith(200, {});

    await expect(deleteAuthUser(user.id)).rejects.toThrow(
      'SUPABASE_SECRET_KEY'
    );
    expect(fetch).not.toHaveBeenCalled();
  });
});
