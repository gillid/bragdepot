import { vi } from 'vitest';
import { stubSupabaseEnvironment } from '#libs/supabase-auth/server/testing';

export {
  call,
  expiredSession,
  toCookie,
  user,
} from '#libs/supabase-auth/server/testing';

export const authIsDown = () => Promise.reject(new TypeError('fetch failed'));

// Fake timers skip the library's retry pauses.
export async function skippingWaits<T>(work: Promise<T>) {
  await vi.advanceTimersByTimeAsync(60_000);

  return work;
}

export function stubAuthEnvironment() {
  vi.stubGlobal('useRuntimeConfig', () => ({
    public: { posthog: { publicKey: 'phc_example' } },
  }));
  stubSupabaseEnvironment();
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
