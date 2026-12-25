import { createApp, eventHandler, toWebHandler } from 'h3';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { track } from './track';

const captureImmediate = vi.hoisted(() => vi.fn(() => Promise.resolve()));

vi.mock('@posthog/nuxt/server', () => ({
  getPostHogServerClient: () => ({ captureImmediate }),
}));

async function send(userId?: string) {
  const app = createApp().use(
    eventHandler((event) => {
      track(event, 'signed_in', {}, userId);

      return 'done';
    })
  );
  await toWebHandler(app)(
    new Request('http://localhost/', {
      headers: { 'x-posthog-distinct-id': 'anonymous-id' },
    })
  );
}

afterEach(() => {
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

  it('creates no person for an anonymous visitor', async () => {
    await send();

    expect(captureImmediate).toHaveBeenCalledWith({
      distinctId: 'anonymous-id',
      event: 'signed_in',
      properties: { $session_id: undefined, $process_person_profile: false },
    });
  });
});
