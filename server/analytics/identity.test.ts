import { createApp, eventHandler, toWebHandler } from 'h3';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { analyticsIdentity } from './identity';

const user = { id: '0b6f6a3e-9f0e-4a55-8d55-3f6f0a1c2b11', name: 'octocat' };
const visitor = '0192f0c4-7b1a-7c3e-9a2d-1f4b5c6d7e8f';
const session = '0192f0c4-8c2b-7d4f-8b3e-2a5c6d7e8f90';

// The SDK sets a second, `_cpm` cookie that holds no identity.
function toCookie(state: object) {
  return `ph_phc_example_posthog_cpm=%7B%22p%22%3A1%7D; ph_phc_example_posthog=${encodeURIComponent(JSON.stringify(state))}`;
}

const anonymous = {
  distinct_id: visitor,
  $sesid: [Date.now(), session, Date.now()],
  $user_state: 'anonymous',
};

async function identify(cookie: string, signedIn = false) {
  let identity: ReturnType<typeof analyticsIdentity> | undefined;
  const app = createApp().use(
    eventHandler((event) => {
      if (signedIn) event.context.user = user;
      identity = analyticsIdentity(event);

      return 'done';
    })
  );
  await toWebHandler(app)(
    new Request('http://localhost/', { headers: { cookie } })
  );

  return identity;
}

beforeEach(() => {
  vi.stubGlobal('useRuntimeConfig', () => ({
    public: { posthog: { publicKey: 'phc_example' } },
  }));
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('analyticsIdentity', () => {
  it('takes the visitor and session from the SDK cookie', async () => {
    expect(await identify(toCookie(anonymous))).toEqual({
      distinctId: visitor,
      sessionId: session,
      isAccount: false,
    });
  });

  it('knows a visitor the SDK has identified as an account', async () => {
    const cookie = toCookie({ ...anonymous, $user_state: 'identified' });

    expect(await identify(cookie)).toMatchObject({ isAccount: true });
  });

  it('drops a session that has been idle too long', async () => {
    const anHourAgo = Date.now() - 60 * 60 * 1000;
    const cookie = toCookie({
      ...anonymous,
      $sesid: [anHourAgo, session, anHourAgo],
    });

    expect(await identify(cookie)).toMatchObject({
      distinctId: visitor,
      sessionId: undefined,
    });
  });

  it('takes no account from a cookie without an id', async () => {
    const cookie = toCookie({ $user_state: 'identified' });

    expect(await identify(cookie)).toMatchObject({
      distinctId: 'server',
      isAccount: false,
    });
  });

  it('prefers the signed-in user', async () => {
    expect(await identify(toCookie(anonymous), true)).toEqual({
      distinctId: user.id,
      sessionId: session,
      isAccount: true,
    });
  });

  it.each([
    ['no cookie', ''],
    ['a cookie that is not JSON', 'ph_phc_example_posthog=nonsense'],
    [
      'values that are not ids',
      toCookie({ distinct_id: 'someone@example.com', $sesid: ['x', 'y'] }),
    ],
  ])('counts %s as the server', async (_, cookie) => {
    expect(await identify(cookie)).toEqual({
      distinctId: 'server',
      sessionId: undefined,
      isAccount: false,
    });
  });
});
