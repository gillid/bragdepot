import { createApp, eventHandler, toWebHandler } from 'h3';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { relay } from './relay';
import { proxyTarget } from './target';

const config = '{"analytics":{"endpoint":"/i/v0/e/"},"hasFeatureFlags":false}';

async function relayed(path: string, status = 200) {
  vi.stubGlobal('fetch', () =>
    Promise.resolve(new Response(config, { status }))
  );
  const app = createApp().use(
    eventHandler((event) => {
      const target = proxyTarget(path, '');

      return target && relay(event, target);
    })
  );
  // Bound before the stub, so this reaches h3 and not the fake PostHog.
  const response = await toWebHandler(app)(new Request('http://localhost/'));

  return response.text();
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('relay', () => {
  it('rewrites the SDK config', async () => {
    expect(await relayed('array/phc_test/config')).toBe(
      '{"hasFeatureFlags":false}'
    );
  });

  it.each([
    ['another response', 'e/', 200],
    ['a failed config request', 'array/phc_test/config', 404],
  ])('passes %s through untouched', async (_, path, status) => {
    expect(await relayed(path, status)).toBe(config);
  });
});
