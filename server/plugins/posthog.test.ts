import { createApp, eventHandler, toWebHandler } from 'h3';
import { afterEach, describe, expect, it, vi } from 'vitest';

const captureExceptionImmediate = vi.hoisted(() =>
  vi.fn(() => Promise.resolve())
);

vi.mock('@posthog/nuxt/server', () => ({
  getPostHogServerClient: () => ({ options: {}, captureExceptionImmediate }),
}));

async function reportedProperties(userId?: string) {
  let onError: ((error: Error, context: object) => void) | undefined;
  vi.stubGlobal('defineNitroPlugin', (plugin: unknown) => plugin);
  vi.stubGlobal('useRuntimeConfig', () => ({
    public: { posthog: { publicKey: 'phc_example' } },
  }));
  const { default: plugin } = await import('./posthog');
  Reflect.apply(plugin, undefined, [
    {
      hooks: {
        hook: (_: string, handler: typeof onError) => (onError = handler),
      },
    },
  ]);
  const app = createApp().use(
    eventHandler((event) => {
      event.waitUntil = () => {};
      if (userId) event.context.user = { id: userId, name: 'octocat' };
      onError?.(new Error('boom'), { event });

      return 'done';
    })
  );
  await toWebHandler(app)(new Request('http://localhost/'));

  return captureExceptionImmediate.mock.lastCall;
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

describe('server exceptions', () => {
  it('create no person for an anonymous visitor', async () => {
    expect(await reportedProperties()).toContainEqual(
      expect.objectContaining({
        distinctId: 'server',
        properties: expect.objectContaining({
          $process_person_profile: false,
        }),
      })
    );
  });

  it('belong to the signed-in account', async () => {
    const account = '0b6f6a3e-9f0e-4a55-8d55-3f6f0a1c2b11';

    expect(await reportedProperties(account)).toContainEqual(
      expect.objectContaining({
        distinctId: account,
        properties: expect.not.objectContaining({
          $process_person_profile: false,
        }),
      })
    );
  });
});
