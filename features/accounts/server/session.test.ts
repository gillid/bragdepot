import { createApp, eventHandler, toWebHandler, type H3Event } from 'h3';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { track } from '#libs/analytics/server/track';
import { reportError } from '#libs/analytics/server/report-error';
import {
  completeSignIn,
  getCurrentUser,
  recordRefusedSignIn,
  signOut,
  startGithubSignIn,
} from './session';

vi.mock('#libs/analytics/server/track', () => ({ track: vi.fn() }));
vi.mock('#libs/analytics/server/report-error', () => ({
  reportError: vi.fn(),
}));

const user = { id: '0b6f6a3e-9f0e-4a55-8d55-3f6f0a1c2b11' };

function toCookie(value: unknown) {
  return 'base64-' + Buffer.from(JSON.stringify(value)).toString('base64url');
}

const expiredSession = toCookie({
  access_token: 'eyJhbGciOiJFUzI1NiJ9.eyJleHAiOjF9.x',
  refresh_token: 'refresh',
  token_type: 'bearer',
  expires_in: 1,
  expires_at: 1,
  user,
});

const authIsDown = () => Promise.reject(new TypeError('fetch failed'));

async function call<T>(
  cookie: string,
  run: (event: H3Event) => Promise<T>,
  headers: Record<string, string> = {}
) {
  let result: T | undefined;
  const app = createApp().use(
    eventHandler(async (event) => {
      result = await run(event);

      return 'done';
    })
  );
  const response = await toWebHandler(app)(
    new Request('http://localhost/', { headers: { cookie, ...headers } })
  );

  return { result, cookies: response.headers.getSetCookie() };
}

// Fake timers skip the library's retry pauses.
async function skippingWaits<T>(work: Promise<T>) {
  await vi.advanceTimersByTimeAsync(60_000);

  return work;
}

describe('startGithubSignIn', () => {
  it('records the start and keeps the secret key out of the URL', async () => {
    vi.stubEnv('SUPABASE_SECRET_KEY', 'sb_secret_example');

    const { result } = await call('', (event) =>
      startGithubSignIn(event, 'http://localhost/api/auth/callback')
    );

    expect(result).not.toContain('sb_secret');
    expect(track).toHaveBeenCalledWith(
      expect.anything(),
      'sign_in_started',
      {}
    );
  });
});

beforeEach(() => {
  vi.stubGlobal('useRuntimeConfig', () => ({
    public: { posthog: { publicKey: 'phc_example' } },
  }));
  vi.stubEnv('SUPABASE_URL', 'http://auth.test');
  vi.stubEnv('SUPABASE_PUBLISHABLE_KEY', 'sb_publishable_example');
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

describe('completeSignIn', () => {
  const verifier = `sb-auth-auth-token-code-verifier=${toCookie('verifier')}`;

  it('saves the session out of reach of page scripts', async () => {
    vi.stubGlobal('fetch', () =>
      Promise.resolve(
        Response.json({
          access_token: 'access',
          refresh_token: 'refresh',
          token_type: 'bearer',
          expires_in: 3600,
          user,
        })
      )
    );

    const { result, cookies } = await call(verifier, (event) =>
      completeSignIn(event, 'code')
    );

    expect(result).toBe(user.id);
    expect(cookies).toContainEqual(
      expect.stringMatching(/^sb-auth-auth-token=base64-.*HttpOnly/)
    );
  });

  it.each([
    [400, 0],
    [404, 0],
    [401, 1],
    [429, 1],
    [500, 1],
  ])('reports a %i from the exchange %i times', async (status, times) => {
    vi.stubGlobal('fetch', () =>
      Promise.resolve(Response.json({ msg: 'nope' }, { status }))
    );

    const { result } = await call(verifier, (event) =>
      completeSignIn(event, 'code')
    );

    expect(result).toBeUndefined();
    expect(reportError).toHaveBeenCalledTimes(times);
    expect(track).toHaveBeenCalledWith(expect.anything(), 'sign_in_failed', {
      reason: 'exchange_failed',
    });
  });

  it('records the sign-in against the account', async () => {
    vi.stubGlobal('fetch', () =>
      Promise.resolve(
        Response.json({
          access_token: 'access',
          refresh_token: 'refresh',
          token_type: 'bearer',
          expires_in: 3600,
          user,
        })
      )
    );

    await call(verifier, (event) => completeSignIn(event, 'code'));

    expect(track).toHaveBeenCalledWith(
      expect.anything(),
      'signed_in',
      {},
      user.id
    );
  });
});

describe('recordRefusedSignIn', () => {
  it.each([
    ['access_denied', undefined, { reason: 'cancelled' }],
    [
      'access_denied',
      'signup_disabled',
      { reason: 'refused', cause: 'signup_disabled' },
    ],
    ['server_error', undefined, { reason: 'refused', cause: 'server_error' }],
    ['anything', '<script>', { reason: 'refused', cause: undefined }],
    ['server_error', 'unlisted', { reason: 'refused', cause: 'server_error' }],
  ])(
    'records %s with code %s without an error report',
    async (error, code, properties) => {
      await call('', async (event) => recordRefusedSignIn(event, error, code));

      expect(track).toHaveBeenCalledWith(
        expect.anything(),
        'sign_in_failed',
        properties
      );
      expect(reportError).not.toHaveBeenCalled();
    }
  );
});

describe('getCurrentUser', () => {
  it('asks Auth nothing for an anonymous visitor', async () => {
    const fetch = vi.fn();
    vi.stubGlobal('fetch', fetch);

    const { result } = await call('theme=dark', getCurrentUser);

    expect(result).toBeUndefined();
    expect(fetch).not.toHaveBeenCalled();
  });

  it('treats the visitor as anonymous and reports when Auth is down', async () => {
    vi.useFakeTimers();
    vi.stubGlobal('fetch', authIsDown);
    let unavailable: boolean | undefined;

    const { result } = await skippingWaits(
      call(`sb-auth-auth-token=${expiredSession}`, async (event) => {
        const user = await getCurrentUser(event);
        unavailable = event.context.authUnavailable;

        return user;
      })
    );

    expect(result).toBeUndefined();
    expect(unavailable).toBe(true);
    expect(reportError).toHaveBeenCalled();
  });

  // Fails as an unhandled rejection if the auth-js patch is lost.
  it('survives a forged session cookie', async () => {
    const forged = toCookie({
      access_token: '',
      refresh_token: '',
      expires_at: 1,
    });

    const { result } = await call(
      `sb-auth-auth-token=${forged}`,
      getCurrentUser
    );
    await new Promise((resolve) => setTimeout(resolve, 20));

    expect(result).toBeUndefined();
    expect(reportError).not.toHaveBeenCalled();
  });

  it('reports nothing for a token whose header is not an object', async () => {
    const forged = toCookie({
      access_token: 'bnVsbA.eyJleHAiOjk5OTk5OTk5OTl9.x',
      refresh_token: 'refresh',
      expires_at: 9999999999,
    });

    const { result } = await call(
      `sb-auth-auth-token=${forged}`,
      getCurrentUser
    );

    expect(result).toBeUndefined();
    expect(reportError).not.toHaveBeenCalled();
  });

  it.each([
    ['sb_secret_example', 'sb_secret_example', '203.0.113.7'],
    ['', 'sb_publishable_example', null],
  ])(
    'with secret key "%s" calls Auth as %s forwarding %s',
    async (secret, key, ip) => {
      vi.stubEnv('SUPABASE_SECRET_KEY', secret);
      const fetch = vi.fn<typeof globalThis.fetch>(() =>
        Promise.resolve(Response.json({}, { status: 400 }))
      );
      vi.stubGlobal('fetch', fetch);

      await call(`sb-auth-auth-token=${expiredSession}`, getCurrentUser, {
        'x-forwarded-for': '203.0.113.7',
      });

      const sent = new Headers(fetch.mock.calls[0]?.[1]?.headers);
      expect(sent.get('apikey')).toBe(key);
      expect(sent.get('sb-forwarded-for')).toBe(ip);
    }
  );

  it('does not call a refused refresh an outage', async () => {
    vi.stubGlobal('fetch', () =>
      Promise.resolve(Response.json({ msg: 'gone' }, { status: 400 }))
    );

    const { result } = await call(
      `sb-auth-auth-token=${expiredSession}`,
      async (event) => {
        await getCurrentUser(event);

        return event.context.authUnavailable;
      }
    );

    expect(result).toBeUndefined();
  });

  // A token with no key id is checked by asking Auth, without any refresh.
  it.each([
    [401, true],
    [429, true],
    [403, undefined],
  ])(
    'after a %i from the check, calls Auth unavailable: %s',
    async (status, unavailable) => {
      const live = toCookie({
        access_token: 'eyJhbGciOiJIUzI1NiJ9.eyJleHAiOjk5OTk5OTk5OTl9.c2ln',
        refresh_token: 'refresh',
        expires_at: 9999999999,
      });
      vi.stubGlobal('fetch', () =>
        Promise.resolve(Response.json({ msg: 'no' }, { status }))
      );

      const { result } = await call(
        `sb-auth-auth-token=${live}`,
        async (event) => {
          await getCurrentUser(event);

          return event.context.authUnavailable;
        }
      );

      expect(result).toBe(unavailable);
    }
  );

  it('keeps pages up when auth is not configured', async () => {
    vi.stubEnv('SUPABASE_URL', '');

    const { result } = await call('', getCurrentUser);

    expect(result).toBeUndefined();
    expect(reportError).toHaveBeenCalled();
  });
});

describe('signOut', () => {
  const identified = `ph_phc_example_posthog=${encodeURIComponent(JSON.stringify({ distinct_id: user.id, $user_state: 'identified' }))}`;

  it('records it for a signed-in browser even when Auth is down', async () => {
    vi.useFakeTimers();
    vi.stubGlobal('fetch', authIsDown);

    await skippingWaits(
      call(`sb-auth-auth-token=${expiredSession}; ${identified}`, signOut)
    );

    expect(track).toHaveBeenCalledWith(expect.anything(), 'signed_out', {});
  });

  it('clears a forged session that makes the library throw', async () => {
    const forged = toCookie({
      access_token: 'x',
      refresh_token: '',
      expires_at: 1,
    });

    const { cookies } = await call(`sb-auth-auth-token=${forged}`, signOut);

    expect(cookies).toContainEqual(
      expect.stringMatching(/^sb-auth-auth-token=; Max-Age=0/)
    );
  });

  it('records nothing when nobody was signed in', async () => {
    await call('', signOut);

    expect(track).not.toHaveBeenCalled();
  });

  it('leaves no cookie behind after refreshing an expired session', async () => {
    vi.stubGlobal('fetch', () =>
      Promise.resolve(
        Response.json({
          access_token: 'access',
          refresh_token: 'refresh',
          token_type: 'bearer',
          expires_in: 3600,
          user,
        })
      )
    );
    // In two chunks, while the refreshed session fits in one cookie.
    const half = Math.ceil(expiredSession.length / 2);
    const chunks = `sb-auth-auth-token.0=${expiredSession.slice(0, half)}; sb-auth-auth-token.1=${expiredSession.slice(half)}`;

    const { cookies } = await call(chunks, signOut);

    // The browser keeps the last Set-Cookie of each name.
    const kept = new Map(
      cookies.map((cookie) => {
        const [name = '', value = ''] = cookie.split(';')[0]?.split('=') ?? [];

        return [name, value];
      })
    );
    expect([...kept.values()].filter(Boolean)).toEqual([]);
  });

  it('reports a rejected key met while refreshing', async () => {
    vi.stubGlobal('fetch', () =>
      Promise.resolve(
        Response.json({ message: 'Invalid API key' }, { status: 401 })
      )
    );

    await call(`sb-auth-auth-token=${expiredSession}`, signOut);

    expect(reportError).toHaveBeenCalled();
  });

  it('clears the session even when Auth is down', async () => {
    vi.useFakeTimers();
    vi.stubGlobal('fetch', authIsDown);

    const { cookies } = await skippingWaits(
      call(`sb-auth-auth-token=${expiredSession}`, signOut)
    );

    expect(cookies).toContainEqual(
      expect.stringMatching(/^sb-auth-auth-token=; Max-Age=0/)
    );
  });
});
