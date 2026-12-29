import { createApp, eventHandler, toWebHandler, type H3Event } from 'h3';
import { vi } from 'vitest';

export const user = { id: '0b6f6a3e-9f0e-4a55-8d55-3f6f0a1c2b11' };

export function toCookie(value: unknown) {
  return 'base64-' + Buffer.from(JSON.stringify(value)).toString('base64url');
}

export const expiredSession = toCookie({
  access_token: 'eyJhbGciOiJFUzI1NiJ9.eyJleHAiOjF9.x',
  refresh_token: 'refresh',
  token_type: 'bearer',
  expires_in: 1,
  expires_at: 1,
  user,
});

export const authIsDown = () => Promise.reject(new TypeError('fetch failed'));

export async function call<T>(
  cookie: string,
  run: (event: H3Event) => Promise<T>,
  headers: Record<string, string> = {}
) {
  let result: T | undefined;
  const app = createApp().use(
    eventHandler(async (event) => {
      result = await run(event);

      return 'done';
    })
  );
  const response = await toWebHandler(app)(
    new Request('http://localhost/', { headers: { cookie, ...headers } })
  );

  return { result, cookies: response.headers.getSetCookie() };
}

// Fake timers skip the library's retry pauses.
export async function skippingWaits<T>(work: Promise<T>) {
  await vi.advanceTimersByTimeAsync(60_000);

  return work;
}

export function stubAuthEnvironment() {
  vi.stubGlobal('useRuntimeConfig', () => ({
    public: { posthog: { publicKey: 'phc_example' } },
  }));
  vi.stubEnv('SUPABASE_URL', 'http://auth.test');
  vi.stubEnv('SUPABASE_PUBLISHABLE_KEY', 'sb_publishable_example');
}

// The values the browser is left holding: it keeps the last Set-Cookie of each name.
export function keptCookies(cookies: string[]) {
  const kept = new Map(
    cookies.map((cookie) => {
      const [name = '', value = ''] = cookie.split(';')[0]?.split('=') ?? [];

      return [name, value];
    })
  );

  return [...kept.values()].filter(Boolean);
}
