import type { AuthError, User } from '@supabase/supabase-js';
import type { H3Event } from 'h3';
import { track } from '../analytics/track';
import { createAuthClient } from '../auth/client';
import { toCurrentUser } from '../auth/current-user';
import { reportError } from '../utils/report-error';

// Other 4xx answers are ordinary ends of a session or sign-in; a rejected key or rate limit is not.
function reportBreakage(event: H3Event, error: AuthError | null) {
  if (!error) return;

  const status = error.status ?? 0;
  if (status === 0 || status === 401 || status === 429 || status >= 500) {
    reportError(event, error);
  }
}

// Supabase has no sign-up flag: a first sign-in happens as the account is created.
function isFirstSignIn({ created_at, last_sign_in_at = '' }: User) {
  return Date.parse(last_sign_in_at) - Date.parse(created_at) < 10_000;
}

export async function getCurrentUser(event: H3Event) {
  try {
    const { data, error } = await createAuthClient(event).auth.getClaims();
    reportBreakage(event, error);

    return toCurrentUser(data?.claims);
  } catch (error) {
    // Broken auth must not take the public pages with it.
    reportError(event, error);

    return undefined;
  }
}

export async function startGithubSignIn(event: H3Event, callbackUrl: string) {
  const { data, error } = await createAuthClient(event).auth.signInWithOAuth({
    provider: 'github',
    options: { redirectTo: callbackUrl },
  });
  if (error) throw error;

  return data.url;
}

// Declining on GitHub is a choice; any other error means sign-in is broken.
export function recordRefusedSignIn(
  event: H3Event,
  reason: string,
  code?: string
) {
  // Supabase's own refusals also say access_denied, but carry a code.
  const cancelled = reason === 'access_denied' && !code;
  track(event, 'sign_in_failed', {
    reason: cancelled ? 'cancelled' : 'refused',
  });
  if (!cancelled) {
    reportError(event, new Error('GitHub sign-in was refused'));
  }
}

export async function completeSignIn(event: H3Event, code: string) {
  const { data, error } =
    await createAuthClient(event).auth.exchangeCodeForSession(code);
  reportBreakage(event, error);

  if (error) {
    track(event, 'sign_in_failed', { reason: 'exchange_failed' });

    return false;
  }
  const name = isFirstSignIn(data.user) ? 'signed_up' : 'signed_in';
  track(event, name, {}, data.user.id);

  return true;
}

export async function signOut(event: H3Event) {
  const { auth } = createAuthClient(event);
  // Logout skips the auth middleware, and the account is unknown once signed out.
  const claims = await auth.getClaims().catch((error: unknown) => {
    reportError(event, error);

    return undefined;
  });
  const user = toCurrentUser(claims?.data?.claims);
  // Local scope: other devices stay signed in. The cookies go even if Auth is down.
  const { error } = await auth.signOut({ scope: 'local' });
  // An expired session is refreshed by `getClaims`, which then holds the only error.
  reportBreakage(event, error ?? claims?.error ?? null);
  if (user) track(event, 'signed_out', {}, user.id);
}
