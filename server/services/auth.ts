import type { AuthError } from '@supabase/supabase-js';
import type { H3Event } from 'h3';
import { analyticsIdentity } from '../analytics/identity';
import { track } from '../analytics/track';
import { createAuthClient } from '../auth/client';
import { toCurrentUser } from '../auth/current-user';
import { clearSessionCookies } from '../auth/session-cookies';
import { reportError } from '../utils/report-error';

// Other 4xx answers are ordinary ends of a session or sign-in; a rejected key or rate limit is not.
function reportBreakage(event: H3Event, error: AuthError | null) {
  if (!error) return;

  const status = error.status ?? 0;
  if (status === 0 || status === 401 || status === 429 || status >= 500) {
    reportError(event, error);
  }
}

export async function getCurrentUser(event: H3Event) {
  let auth;
  try {
    ({ auth } = createAuthClient(event));
  } catch (error) {
    // Broken auth must not take the public pages with it.
    reportError(event, error);

    return undefined;
  }

  try {
    const { data, error } = await auth.getClaims();
    reportBreakage(event, error);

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

// The error parameters are the caller's text, so only known values are recorded.
const REFUSAL_CAUSES = [
  'access_denied',
  'invalid_request',
  'invalid_scope',
  'server_error',
  'temporarily_unavailable',
  'unauthorized_client',
  'unsupported_response_type',
  'bad_oauth_callback',
  'bad_oauth_state',
  'provider_disabled',
  'provider_email_needs_verification',
  'signup_disabled',
  'unexpected_failure',
  'user_banned',
  'validation_failed',
] as const;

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
