import type { AuthError } from '@supabase/supabase-js';
import type { H3Event } from 'h3';
import { REFUSAL_CAUSES } from '#libs/analytics/server/events';
import { analyticsIdentity } from '#libs/analytics/server/identity';
import { track } from '#libs/analytics/server/track';
import { createAuthClient } from '#libs/supabase-auth/server/client';
import { toCurrentUser } from '../auth/current-user';
import { clearSessionCookies } from '#libs/supabase-auth/server/session-cookies';
import { reportError } from '#libs/analytics/server/report-error';

// Other 4xx answers are ordinary ends of a session or sign-in; a rejected key or rate limit is not.
function reportBreakage(event: H3Event, error: AuthError | null) {
  if (!error) return false;

  const status = error.status ?? 0;
  const isBreakage =
    status === 0 || status === 401 || status === 429 || status >= 500;
  if (isBreakage) reportError(event, error);

  return isBreakage;
}

export async function getCurrentUser(event: H3Event) {
  let auth;
  try {
    ({ auth } = createAuthClient(event));
  } catch (error) {
    // Broken auth must not take the public pages with it.
    reportError(event, error);
    event.context.authUnavailable = true;

    return undefined;
  }

  try {
    const { data, error } = await auth.getClaims();
    if (reportBreakage(event, error)) event.context.authUnavailable = true;

    return toCurrentUser(data?.claims);
  } catch {
    // Auth failures are returned, so only a malformed cookie, which anyone can send, throws.
    return undefined;
  }
}

export async function startGithubSignIn(event: H3Event, callbackUrl: string) {
  const { data, error } = await createAuthClient(event).auth.signInWithOAuth({
    provider: 'github',
    options: { redirectTo: callbackUrl },
  });
  if (error) throw error;
  track(event, 'sign_in_started', {});

  return data.url;
}

// Anyone can call the callback, so a refusal is an event and never an error report.
export function recordRefusedSignIn(
  event: H3Event,
  reason: string,
  code?: string
) {
  // Declining on GitHub is a choice. Supabase's own refusals also say access_denied, but carry a code.
  if (reason === 'access_denied' && !code) {
    track(event, 'sign_in_failed', { reason: 'cancelled' });
    return;
  }
  // The code says more than the error, when it is one we know.
  const cause =
    REFUSAL_CAUSES.find((known) => known === code) ??
    REFUSAL_CAUSES.find((known) => known === reason);
  track(event, 'sign_in_failed', { reason: 'refused', cause });
}

export async function completeSignIn(event: H3Event, code: string) {
  const { data, error } =
    await createAuthClient(event).auth.exchangeCodeForSession(code);
  reportBreakage(event, error);

  if (error) {
    track(event, 'sign_in_failed', { reason: 'exchange_failed' });

    return undefined;
  }
  track(event, 'signed_in', {}, data.user.id);

  return data.user.id;
}

// Local scope: other devices stay signed in.
export async function endSession(event: H3Event) {
  const { auth } = createAuthClient(event);
  try {
    // The cookies go even if Auth is down.
    const { error } = await auth.signOut({ scope: 'local' });
    reportBreakage(event, error);
  } catch {
    // A malformed cookie makes the library throw before it removes anything.
    clearSessionCookies(event);
  }
}

export async function signOut(event: H3Event) {
  await endSession(event);
  // From the browser's own id, so Auth being down does not lose the event.
  if (analyticsIdentity(event).isAccount) track(event, 'signed_out', {});
}
