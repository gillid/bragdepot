import { createServerClient } from '@supabase/ssr';
import {
  deleteCookie,
  parseCookies,
  setCookie,
  setResponseHeaders,
  type H3Event,
} from 'h3';
import { useAuthEnv } from '../utils/env';
import { authFetch } from './fetch';
import { withoutUnusableSessions } from './session-cookie';

declare module 'h3' {
  interface H3EventContext {
    authClient?: ReturnType<typeof createAuthClient>;
  }
}

// One per request, so that a token rotated by one step is what the next one reads.
export function useAuthClient(event: H3Event) {
  event.context.authClient ??= createAuthClient(event);

  return event.context.authClient;
}

function createAuthClient(event: H3Event) {
  const env = useAuthEnv();
  const received = new Map(Object.entries(parseCookies(event)));
  const jar = withoutUnusableSessions(received);
  // Left in the browser, junk would shadow the chunks of the next session.
  for (const name of received.keys()) {
    if (!jar.has(name)) deleteCookie(event, name, { path: '/' });
  }

  return createServerClient(env.SUPABASE_URL, env.SUPABASE_PUBLISHABLE_KEY, {
    // Only the server reads the session, so page scripts never need the tokens.
    cookieOptions: {
      httpOnly: true,
      secure: !import.meta.dev,
      sameSite: 'lax',
      path: '/',
    },
    cookies: {
      getAll: () => Array.from(jar, ([name, value]) => ({ name, value })),
      setAll: (cookies, headers) => {
        // A refresh that outlived its deadline can finish after the response.
        if (event.node.res.headersSent) return;

        for (const { name, value, options } of cookies) {
          if (value) jar.set(name, value);
          else jar.delete(name);
          setCookie(event, name, value, options);
        }
        setResponseHeaders(event, headers);
      },
    },
    global: { fetch: authFetch },
  });
}
