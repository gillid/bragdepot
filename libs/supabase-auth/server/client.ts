import {
  createServerClient,
  parseCookieHeader,
  serializeCookieHeader,
} from '@supabase/ssr';
import {
  appendHeader,
  getHeader,
  getRequestIP,
  setResponseHeaders,
  type H3Event,
} from 'h3';
import { useAuthEnv } from '#libs/env/server/auth';
import { fetchWithTimeout } from './fetch-with-timeout';

// Follows Supabase's Nuxt recipe: https://supabase.com/docs/guides/auth/server-side/creating-a-client
function buildAuthClient(event: H3Event) {
  const env = useAuthEnv();
  // The library must read back what it wrote, or a refresh during log out leaves cookies behind.
  const cookieJar = new Map(
    parseCookieHeader(getHeader(event, 'cookie') ?? '').map(
      ({ name, value = '' }) => [name, value]
    )
  );

  // Auth counts its per-IP rate limits by this header, but only alongside a secret key.
  const ip = env.SUPABASE_SECRET_KEY
    ? getRequestIP(event, { xForwardedFor: true })
    : undefined;
  const key = env.SUPABASE_SECRET_KEY || env.SUPABASE_PUBLISHABLE_KEY;

  return createServerClient(env.SUPABASE_URL, key, {
    global: {
      fetch: fetchWithTimeout,
      headers: ip ? { 'sb-forwarded-for': ip } : {},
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

const clients = new WeakMap<H3Event, ReturnType<typeof buildAuthClient>>();

// One per request: a second one would read the cookies as they came in, not as since refreshed.
export function createAuthClient(event: H3Event) {
  const client = clients.get(event) ?? buildAuthClient(event);
  clients.set(event, client);

  return client;
}
