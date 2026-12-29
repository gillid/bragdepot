import { createApp, eventHandler, toWebHandler } from 'h3';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { track } from './track';

const anonymousId = '7d8e4c1a-2b3f-4a6d-9c0e-5f1a2b3c4d5e';
const waitUntil = vi.fn();
const captureImmediate = vi.hoisted(() => vi.fn(() => Promise.resolve()));

vi.mock('@posthog/nuxt/server', () => ({
  getPostHogServerClient: () => ({ captureImmediate }),
}));

async function send(userId?: string) {
  const app = createApp().use(
    eventHandler((event) => {
      // Nitro adds this; a bare h3 event has none.
      event.waitUntil = waitUntil;
      track(event, 'signed_in', {}, userId);

      return 'done';
    })
  );
  await toWebHandler(app)(
    new Request('http://localhost/', {
      headers: {
        cookie: `ph_phc_example_posthog=${encodeURIComponent(JSON.stringify({ distinct_id: anonymousId }))}`,
      },
    })
  );
}

beforeEach(() => {
  vi.stubGlobal('useRuntimeConfig', () => ({
    public: { posthog: { publicKey: 'phc_example' } },
  }));
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

describe('track', () => {
  it('records an event against the account', async () => {
    await send('account-id');

    expect(captureImmediate).toHaveBeenCalledWith({
      distinctId: 'account-id',
      event: 'signed_in',
      properties: { $session_id: undefined },
    });
  });

  it('keeps the function alive until the event is sent', async () => {
    await send();

    expect(waitUntil).toHaveBeenCalledWith(expect.any(Promise));
  });

  it('creates no person for an anonymous visitor', async () => {
    await send();

    expect(captureImmediate).toHaveBeenCalledWith({
      distinctId: anonymousId,
      event: 'signed_in',
      properties: { $session_id: undefined, $process_person_profile: false },
    });
  });
});
