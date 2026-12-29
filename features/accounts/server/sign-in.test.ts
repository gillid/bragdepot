import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { reportError } from '#libs/analytics/server/report-error';
import { track } from '#libs/analytics/server/track';
import { recordAccount } from './account';
import {
  completeSignIn,
  recordRefusedSignIn,
  startGithubSignIn,
} from './sign-in';
import { call, stubAuthEnvironment, toCookie, user } from './testing';

vi.mock('./account', () => ({ recordAccount: vi.fn() }));
vi.mock('#libs/analytics/server/track', () => ({ track: vi.fn() }));
vi.mock('#libs/analytics/server/report-error', () => ({
  reportError: vi.fn(),
}));

beforeEach(stubAuthEnvironment);

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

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
    expect(recordAccount).not.toHaveBeenCalled();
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
    expect(recordAccount).toHaveBeenCalledWith(expect.anything(), user.id);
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
