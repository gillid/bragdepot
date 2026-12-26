import { createApp, eventHandler, toWebHandler, type H3Event } from 'h3';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { track } from '../analytics/track';
import { insertUserIfMissing } from '../db/users';
import { reportError } from '../utils/report-error';
import { recordAccount } from './accounts';

vi.mock('../analytics/track', () => ({ track: vi.fn() }));
vi.mock('../utils/report-error', () => ({ reportError: vi.fn() }));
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
