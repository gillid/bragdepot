import { createApp, eventHandler, toWebHandler, type H3Event } from 'h3';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { track } from '#libs/analytics/server/track';
import middleware from '../middleware/auth';
import { insertUserIfMissing } from '../db/users';
import { reportError } from '#libs/analytics/server/report-error';
import { deleteAccount, recordAccount } from './accounts';

vi.mock('#libs/analytics/server/track', () => ({ track: vi.fn() }));
vi.mock('#libs/analytics/server/report-error', () => ({
  reportError: vi.fn(),
}));
vi.mock('../db/users', () => ({ insertUserIfMissing: vi.fn() }));

const userId = '0b6f6a3e-9f0e-4a55-8d55-3f6f0a1c2b11';
const session = `sb-auth-auth-token=base64-${Buffer.from(
  JSON.stringify({
    access_token: 'access',
    refresh_token: 'refresh',
    expires_at: 9999999999,
  })
).toString('base64url')}`;

async function call(run: (event: H3Event) => Promise<void>) {
  let failure: unknown;
  const app = createApp().use(
    eventHandler(async (event) => {
      await run(event).catch((error: unknown) => {
        failure = error;
      });

      return 'done';
    })
  );
  const response = await toWebHandler(app)(
    new Request('http://localhost/', { headers: { cookie: session } })
  );

  return { failure, cookies: response.headers.getSetCookie() };
}

beforeEach(() => {
  vi.stubGlobal('useRuntimeConfig', () => ({
    public: { posthog: { publicKey: 'phc_example' } },
  }));
  vi.stubEnv('SUPABASE_URL', 'http://auth.test');
  vi.stubEnv('SUPABASE_PUBLISHABLE_KEY', 'sb_publishable_example');
  vi.stubEnv('SUPABASE_SECRET_KEY', 'sb_secret_example');
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.resetAllMocks();
});

describe('recordAccount', () => {
  it('records a sign-up when the account is new', async () => {
    vi.mocked(insertUserIfMissing).mockResolvedValue(true);

    await call((event) => recordAccount(event, userId));

    expect(track).toHaveBeenCalledWith(
      expect.anything(),
      'signed_up',
      {},
      userId
    );
  });

  it('records nothing for a returning account', async () => {
    vi.mocked(insertUserIfMissing).mockResolvedValue(false);

    await call((event) => recordAccount(event, userId));

    expect(track).not.toHaveBeenCalled();
  });

  it('reports a failed write without failing the sign-in', async () => {
    vi.mocked(insertUserIfMissing).mockRejectedValue(new Error('down'));

    const { failure } = await call((event) => recordAccount(event, userId));

    expect(failure).toBeUndefined();
    expect(reportError).toHaveBeenCalled();
    expect(track).not.toHaveBeenCalled();
  });
});

describe('deleteAccount', () => {
  function answerDeletionWith(status: number, body: object) {
    const fetch = vi.fn<typeof globalThis.fetch>((_input, init) =>
      Promise.resolve(
        init?.method === 'POST'
          ? new Response(null, { status: 204 })
          : Response.json(body, {
              status,
              headers: { 'x-supabase-api-version': '2024-01-01' },
            })
      )
    );
    vi.stubGlobal('fetch', fetch);

    return fetch;
  }

  it.each([
    [200, {}],
    [404, { code: 'user_not_found', message: 'User not found' }],
  ])(
    'ends the session and marks the person after a %i',
    async (status, body) => {
      const fetch = answerDeletionWith(status, body);

      const { failure, cookies } = await call((event) =>
        deleteAccount(event, userId, userId)
      );

      expect(failure).toBeUndefined();
      expect(fetch).toHaveBeenCalledWith(
        `http://auth.test/auth/v1/admin/users/${userId}`,
        expect.anything()
      );
      expect(cookies).toContainEqual(
        expect.stringMatching(/^sb-auth-auth-token=; Max-Age=0/)
      );
      expect(track).toHaveBeenCalledWith(
        expect.anything(),
        'account_deleted',
        { $set: { account_deleted: true } },
        userId
      );
    }
  );

  // The refreshed session fits in one cookie, while the old one came in two.
  it('leaves no cookie when the session was refreshed on the way in', async () => {
    const expired = `base64-${Buffer.from(
      JSON.stringify({
        access_token: 'eyJhbGciOiJFUzI1NiJ9.eyJleHAiOjF9.x',
        refresh_token: 'refresh',
        expires_at: 1,
      })
    ).toString('base64url')}`;
    const half = Math.ceil(expired.length / 2);
    let refreshes = 0;
    vi.stubGlobal('fetch', (input: string, init?: RequestInit) => {
      if (String(input).includes('/token') && refreshes++ === 0) {
        return Promise.resolve(
          Response.json({
            access_token: 'access',
            refresh_token: 'next',
            token_type: 'bearer',
            expires_in: 3600,
            user: { id: userId },
          })
        );
      }
      if (init?.method === 'DELETE' || init?.method === 'GET') {
        return Promise.resolve(Response.json({}));
      }
      if (init?.method === 'POST' && String(input).includes('/logout')) {
        return Promise.resolve(new Response(null, { status: 204 }));
      }
      // The account is gone, so its refresh token is too.
      return Promise.resolve(
        Response.json({ msg: 'Invalid Refresh Token' }, { status: 400 })
      );
    });
    const app = createApp()
      .use(middleware)
      .use(
        eventHandler(async (event) => {
          await deleteAccount(event, userId, userId);

          return 'done';
        })
      );

    const response = await toWebHandler(app)(
      new Request('http://localhost/api/account', {
        headers: {
          cookie: `sb-auth-auth-token.0=${expired.slice(0, half)}; sb-auth-auth-token.1=${expired.slice(half)}`,
        },
      })
    );

    // The browser keeps the last Set-Cookie of each name.
    const kept = new Map(
      response.headers.getSetCookie().map((cookie) => {
        const [name = '', value = ''] = cookie.split(';')[0]?.split('=') ?? [];

        return [name, value];
      })
    );
    expect(refreshes).toBeGreaterThan(0);
    expect([...kept.values()].filter(Boolean)).toEqual([]);
  });

  it('deletes nothing when the page showed another account', async () => {
    const fetch = answerDeletionWith(200, {});

    const { failure, cookies } = await call((event) =>
      deleteAccount(event, userId, '7d9d1b52-57a4-4a43-9a53-0e4f4a0c9b77')
    );

    expect(failure).toMatchObject({ statusCode: 409 });
    expect(fetch).not.toHaveBeenCalled();
    expect(cookies).toEqual([]);
    expect(track).not.toHaveBeenCalled();
  });

  it('keeps the session and records nothing when Auth refuses', async () => {
    answerDeletionWith(401, { message: 'Invalid API key' });

    const { failure, cookies } = await call((event) =>
      deleteAccount(event, userId, userId)
    );

    expect(failure).toEqual(new Error('Account deletion failed'));
    expect(cookies).toEqual([]);
    expect(track).not.toHaveBeenCalled();
  });
});
