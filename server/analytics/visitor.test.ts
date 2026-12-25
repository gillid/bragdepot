import { createApp, eventHandler, toWebHandler } from 'h3';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import middleware from '../middleware/visitor';
import { analyticsIdentity } from './identity';

const user = { id: '0b6f6a3e-9f0e-4a55-8d55-3f6f0a1c2b11', name: 'octocat' };
const visitor = '7d8e4c1a-2b3f-4a6d-9c0e-5f1a2b3c4d5e';

async function request(
  headers: Record<string, string>,
  { path = '/', signedIn = false } = {}
) {
  const app = createApp()
    .use(
      eventHandler((event) => {
        if (signedIn) event.context.user = user;
      })
    )
    .use(middleware)
    .use(eventHandler((event) => analyticsIdentity(event).distinctId));
  const response = await toWebHandler(app)(
    new Request(`http://localhost${path}`, { headers })
  );

  return {
    distinctId: await response.text(),
    cookies: response.headers.getSetCookie(),
  };
}

const page = { accept: 'text/html' };
const cookie = `bragdepot-visitor=${visitor}`;

beforeEach(() => {
  vi.stubGlobal('useRuntimeConfig', () => ({
    public: { posthog: { publicKey: 'phc_example' } },
  }));
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('visitor id', () => {
  it('is issued on the first page load and used by that same request', async () => {
    const { distinctId, cookies } = await request(page);

    expect(distinctId).toMatch(/^[0-9a-f-]{36}$/);
    expect(cookies).toEqual([
      expect.stringContaining(`bragdepot-visitor=${distinctId};`),
    ]);
  });

  it('is kept and renewed on later visits', async () => {
    expect(await request({ ...page, cookie })).toEqual({
      distinctId: visitor,
      cookies: [
        expect.stringContaining(
          `bragdepot-visitor=${visitor}; Max-Age=31536000`
        ),
      ],
    });
  });

  it('replaces a cookie that is not an id', async () => {
    const { distinctId } = await request({
      ...page,
      cookie: 'bragdepot-visitor=someone@example.com',
    });

    expect(distinctId).toMatch(/^[0-9a-f-]{36}$/);
  });

  it('gives way to the account and is dropped once signed in', async () => {
    const { distinctId, cookies } = await request(
      { ...page, cookie },
      { signedIn: true }
    );

    expect(distinctId).toBe(user.id);
    expect(cookies).toEqual([
      expect.stringMatching(/^bragdepot-visitor=; Max-Age=0/),
    ]);
  });

  it.each([
    ['/api/health', 'text/html'],
    ['/sw.js', '*/*'],
    ['/__nuxt_error?statusCode=500', 'text/html'],
  ])(
    'is not issued for %s, which counts as the server',
    async (path, accept) => {
      expect(await request({ accept }, { path })).toEqual({
        distinctId: 'server',
        cookies: [],
      });
    }
  );

  it('comes from the browser SDK on API calls', async () => {
    const sdkId = '0192f0c4-7b1a-7c3e-9a2d-1f4b5c6d7e8f';
    const { distinctId } = await request(
      { 'x-posthog-distinct-id': sdkId },
      { path: '/api/entries' }
    );

    expect(distinctId).toBe(sdkId);
  });

  it('ignores a header that is not an id', async () => {
    const { distinctId } = await request(
      { 'x-posthog-distinct-id': 'someone@example.com' },
      { path: '/api/entries' }
    );

    expect(distinctId).toBe('server');
  });
});
