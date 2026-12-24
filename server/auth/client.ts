import { createServerClient } from '@supabase/ssr';
import type { H3Event } from 'h3';
import { useAuthEnv } from '../utils/env';

export function createAuthClient(event: H3Event) {
  const env = useAuthEnv();

  return createServerClient(env.SUPABASE_URL, env.SUPABASE_PUBLISHABLE_KEY, {
    // Only the server reads the session, so page scripts never need the tokens.
    cookieOptions: {
      httpOnly: true,
      secure: !import.meta.dev,
      sameSite: 'lax',
      path: '/',
    },
    cookies: {
      getAll: () =>
        Object.entries(parseCookies(event)).map(([name, value]) => ({
          name,
          value,
        })),
      setAll: (cookies, headers) => {
        for (const { name, value, options } of cookies) {
          setCookie(event, name, value, options);
        }
        setResponseHeaders(event, headers);
      },
    },
  });
}
