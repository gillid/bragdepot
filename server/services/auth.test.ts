import { createApp, eventHandler, toWebHandler, type H3Event } from 'h3';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { reportError } from '../utils/report-error';
import {
  completeSignIn,
  getCurrentUser,
  reportRefusedSignIn,
  signOut,
} from './auth';

vi.mock('../utils/report-error', () => ({ reportError: vi.fn() }));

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

async function call<T>(cookie: string, run: (event: H3Event) => Promise<T>) {
  let result: T | undefined;
  const app = createApp().use(
    eventHandler(async (event) => {
      result = await run(event);

      return 'done';
    })
  );
  const response = await toWebHandler(app)(
    new Request('http://localhost/', { headers: { cookie } })
  );

  return { result, cookies: response.headers.getSetCookie() };
}

// Fake timers skip the deadline and the library's retry pauses.
async function skippingWaits<T>(work: Promise<T>) {
  await vi.advanceTimersByTimeAsync(60_000);

  return work;
}

beforeEach(() => {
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
  it('saves the session without the GitHub tokens', async () => {
    vi.stubGlobal('fetch', () =>
      Promise.resolve(
        Response.json({
          access_token: 'access',
          refresh_token: 'refresh',
          token_type: 'bearer',
          expires_in: 3600,
          provider_token: 'github-access',
          provider_refresh_token: 'github-refresh',
          user,
        })
      )
    );
    const verifier = `sb-auth-auth-token-code-verifier=${toCookie('verifier')}`;

    const { result, cookies } = await call(verifier, (event) =>
      completeSignIn(event, 'code')
    );

    const saved = cookies.find((c) =>
      c.startsWith('sb-auth-auth-token=base64-')
    );
    const value = saved?.split(';')[0]?.split('=base64-')[1] ?? '';
    const session: unknown = JSON.parse(
      Buffer.from(value, 'base64url').toString()
    );
    expect(result).toBe(true);
    expect(session).toMatchObject({ refresh_token: 'refresh' });
    expect(session).not.toHaveProperty('provider_token');
    expect(session).not.toHaveProperty('provider_refresh_token');
  });
});

describe('reportRefusedSignIn', () => {
  it.each([
    ['access_denied', undefined, 0],
    ['access_denied', 'signup_disabled', 1],
    ['server_error', undefined, 1],
  ])('%s with code %s is reported %i times', async (reason, code, times) => {
    await call('', async (event) => reportRefusedSignIn(event, reason, code));

    expect(reportError).toHaveBeenCalledTimes(times);
  });
});

describe('getCurrentUser', () => {
  it('asks Auth nothing for an anonymous visitor', async () => {
    const fetch = vi.fn();
    vi.stubGlobal('fetch', fetch);

    const { result } = await call('theme=dark', getCurrentUser);

    expect(result).toBeUndefined();
    expect(fetch).not.toHaveBeenCalled();
  });

  it('gives up and reports when Auth is down', async () => {
    vi.useFakeTimers();
    vi.stubGlobal('fetch', authIsDown);

    const { result } = await skippingWaits(
      call(`sb-auth-auth-token=${expiredSession}`, getCurrentUser)
    );

    expect(result).toBeUndefined();
    expect(reportError).toHaveBeenCalled();
  });
});

describe('an unusable session cookie', () => {
  it('is expired, so that it cannot shadow the next session', async () => {
    vi.stubGlobal('fetch', vi.fn());

    const { cookies } = await call('sb-auth-auth-token=junk', getCurrentUser);

    expect(cookies).toContainEqual(
      expect.stringMatching(/^sb-auth-auth-token=; Max-Age=0/)
    );
  });
});

describe('signOut', () => {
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
