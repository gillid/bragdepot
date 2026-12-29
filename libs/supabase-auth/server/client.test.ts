import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createAuthClient } from './client';
import { call, expiredSession, stubSupabaseEnvironment, user } from './testing';

// An expired session, so that reading it asks Auth for a new one.
const readSession = (headers?: Record<string, string>) =>
  call(
    `sb-auth-auth-token=${expiredSession}`,
    (event) => createAuthClient(event).auth.getSession(),
    headers
  );

const refreshed = () =>
  Promise.resolve(
    Response.json({
      access_token: 'access',
      refresh_token: 'next',
      token_type: 'bearer',
      expires_in: 3600,
      user,
    })
  );

beforeEach(stubSupabaseEnvironment);

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe('createAuthClient', () => {
  it.each([
    ['sb_secret_example', 'sb_secret_example', '203.0.113.7'],
    ['', 'sb_publishable_example', null],
  ])(
    'with secret key "%s" calls Auth as %s forwarding %s',
    async (secret, key, ip) => {
      vi.stubEnv('SUPABASE_SECRET_KEY', secret);
      const fetch = vi.fn<typeof globalThis.fetch>(refreshed);
      vi.stubGlobal('fetch', fetch);

      await readSession({ 'x-forwarded-for': '203.0.113.7' });

      const sent = new Headers(fetch.mock.calls[0]?.[1]?.headers);
      expect(sent.get('apikey')).toBe(key);
      expect(sent.get('sb-forwarded-for')).toBe(ip);
    }
  );

  it('keeps a refreshed session out of reach of page scripts', async () => {
    vi.stubGlobal('fetch', refreshed);

    const { cookies } = await readSession();

    expect(cookies).toContainEqual(
      expect.stringMatching(/^sb-auth-auth-token=base64-.*HttpOnly/)
    );
  });

  it('shares one client within a request', async () => {
    const { result } = await call('', async (event) => [
      createAuthClient(event),
      createAuthClient(event),
    ]);

    expect(result?.[0]).toBe(result?.[1]);
  });

  it('gives up a request to Auth after five seconds', async () => {
    const deadline = new AbortController();
    const timeout = vi
      .spyOn(AbortSignal, 'timeout')
      .mockReturnValue(deadline.signal);
    let sent: AbortSignal | null | undefined;
    vi.stubGlobal('fetch', (_input: string, init?: RequestInit) => {
      sent = init?.signal;

      return refreshed();
    });

    await readSession();

    expect(timeout).toHaveBeenCalledWith(5_000);
    expect(sent).toBe(deadline.signal);
  });
});
