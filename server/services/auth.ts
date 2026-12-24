import type { H3Event } from 'h3';
import { useAuthClient } from '../auth/client';
import { toCurrentUser } from '../auth/current-user';
import { isUnexpectedAuthError } from '../auth/errors';
import { hasSessionCookie } from '../auth/session-cookie';
import { withDeadline } from '../utils/deadline';

// Bounds the library's retries, which would otherwise stall a page for half a minute.
const SESSION_DEADLINE_MS = 5_000;

function report(event: H3Event, error: Error) {
  useNitroApp().captureError(error, { event });
}

export async function getCurrentUser(event: H3Event) {
  // Anonymous visits need no Supabase client and no auth configuration.
  if (!hasSessionCookie(Object.keys(parseCookies(event)))) return undefined;

  try {
    const { data, error } = await withDeadline(
      useAuthClient(event).auth.getClaims(),
      SESSION_DEADLINE_MS
    );
    if (error && isUnexpectedAuthError(error)) report(event, error);

    return toCurrentUser(data?.claims);
  } catch (error) {
    // Auth being down must not take the public pages with it.
    report(event, error instanceof Error ? error : new Error('Auth failed'));

    return undefined;
  }
}

export async function startGithubSignIn(event: H3Event, callbackUrl: string) {
  const { data, error } = await useAuthClient(event).auth.signInWithOAuth({
    provider: 'github',
    options: { redirectTo: callbackUrl },
  });
  if (error) throw error;

  return data.url;
}

export async function completeSignIn(event: H3Event, code: string) {
  const { auth } = useAuthClient(event);
  const exchange = await auth.exchangeCodeForSession(code);
  // Saving the session again drops the GitHub tokens, which nothing here uses.
  const { error } = exchange.error
    ? exchange
    : await auth.setSession(exchange.data.session);
  if (error && isUnexpectedAuthError(error)) report(event, error);

  return !error;
}

export async function signOut(event: H3Event) {
  // Local scope: other devices stay signed in. The cookies go even if Auth is down.
  const { error } = await useAuthClient(event).auth.signOut({ scope: 'local' });
  if (error && isUnexpectedAuthError(error)) report(event, error);
}
