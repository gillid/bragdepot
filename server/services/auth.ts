import { deleteCookie, parseCookies, type H3Event } from 'h3';
import { useAuthClient } from '../auth/client';
import { toCurrentUser } from '../auth/current-user';
import { isUnexpectedAuthError } from '../auth/errors';
import { sessionCookies } from '../auth/session-cookie';
import { withDeadline } from '../utils/deadline';
import { reportError } from '../utils/report-error';

// Bounds the library's retries, which would otherwise stall a request for half a minute.
const SESSION_DEADLINE_MS = 5_000;

function reportUnexpected(event: H3Event, error: Error | null) {
  if (error && isUnexpectedAuthError(error)) reportError(event, error);
}

function requestSessionCookies(event: H3Event) {
  return sessionCookies(Object.keys(parseCookies(event)));
}

export async function getCurrentUser(event: H3Event) {
  // Anonymous visits need no Supabase client and no auth configuration.
  if (!requestSessionCookies(event).length) return undefined;

  try {
    const { data, error } = await withDeadline(
      useAuthClient(event).auth.getClaims(),
      SESSION_DEADLINE_MS
    );
    reportUnexpected(event, error);

    return toCurrentUser(data?.claims);
  } catch (error) {
    // Auth being down must not take the public pages with it.
    reportError(event, error);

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

// Declining on GitHub is a choice; any other error means sign-in is broken.
export function reportRefusedSignIn(
  event: H3Event,
  reason: string,
  code?: string
) {
  // Supabase's own refusals also say access_denied, but carry a code.
  if (reason !== 'access_denied' || code) {
    reportError(event, new Error('GitHub sign-in was refused'));
  }
}

export async function completeSignIn(event: H3Event, code: string) {
  const { error } =
    await useAuthClient(event).auth.exchangeCodeForSession(code);
  reportUnexpected(event, error);

  return !error;
}

export async function signOut(event: H3Event) {
  const cookies = requestSessionCookies(event);

  try {
    // Local scope: other devices stay signed in.
    const { error } = await withDeadline(
      useAuthClient(event).auth.signOut({ scope: 'local' }),
      SESSION_DEADLINE_MS
    );
    reportUnexpected(event, error);
  } catch (error) {
    reportError(event, error);
  }

  // This device is signed out even when Auth could not be told.
  for (const name of cookies) deleteCookie(event, name, { path: '/' });
}
