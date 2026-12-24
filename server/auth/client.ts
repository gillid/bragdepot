import {
  createServerClient,
  parseCookieHeader,
  serializeCookieHeader,
} from '@supabase/ssr';
import { appendHeader, getHeader, setResponseHeaders, type H3Event } from 'h3';
import { useAuthEnv } from '../utils/env';

const REQUEST_TIMEOUT_MS = 5_000;

// Follows Supabase's Nuxt recipe: https://supabase.com/docs/guides/auth/server-side/creating-a-client
export function createAuthClient(event: H3Event) {
  const env = useAuthEnv();
  // The library must read back what it wrote, or a refresh during log out leaves cookies behind.
  const cookieJar = new Map(
    parseCookieHeader(getHeader(event, 'cookie') ?? '').map(
      ({ name, value = '' }) => [name, value]
    )
  );

  return createServerClient(env.SUPABASE_URL, env.SUPABASE_PUBLISHABLE_KEY, {
    // A stalled connection would otherwise hold the page until the function limit.
    global: {
      fetch: (input, init) =>
        fetch(input, {
          ...init,
          signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
        }),
    },
    // Only the server reads the session, so page scripts never need the tokens.
    cookieOptions: { httpOnly: true, secure: !import.meta.dev },
    cookies: {
      getAll: () => Array.from(cookieJar, ([name, value]) => ({ name, value })),
      setAll: (cookies, headers) => {
        for (const { name, value, options } of cookies) {
          if (value) cookieJar.set(name, value);
          else cookieJar.delete(name);
          appendHeader(
            event,
            'set-cookie',
            serializeCookieHeader(name, value, options)
          );
        }
        setResponseHeaders(event, headers);
      },
    },
  });
}
