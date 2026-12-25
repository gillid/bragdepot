import { createApp, eventHandler, toWebHandler } from 'h3';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { relay } from './relay';
import { proxyTarget } from './target';

const reportError = vi.hoisted(() => vi.fn());

vi.mock('../report-error', () => ({ reportError }));

const config = '{"analytics":{"endpoint":"/i/v0/e/"},"hasFeatureFlags":false}';

async function relayed(
  path: string,
  status = 200,
  body = config,
  method = 'GET'
) {
  vi.stubGlobal('fetch', () => Promise.resolve(new Response(body, { status })));
  const app = createApp().use(
    eventHandler((event) => {
      const target = proxyTarget(path, '');

      return target && relay(event, target);
    })
  );
  const response = await toWebHandler(app)(
    new Request('http://localhost/', { method })
  );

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

  it('passes on and reports a config it cannot read', async () => {
    expect(await relayed('array/phc_test/config', 200, 'nonsense')).toBe(
      'nonsense'
    );
    expect(reportError).toHaveBeenCalled();
  });

  it('leaves a request without a body alone', async () => {
    await relayed('array/phc_test/config', 200, '', 'HEAD');

    expect(reportError).not.toHaveBeenCalled();
  });

  it.each([
    ['another response', 'e/', 200],
    ['a failed config request', 'array/phc_test/config', 404],
  ])('passes %s through untouched', async (_, path, status) => {
    expect(await relayed(path, status)).toBe(config);
  });
});
