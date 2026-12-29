import type { H3Event } from 'h3';
import { analyticsIdentity } from '#libs/analytics/server/identity';
import { reportError } from '#libs/analytics/server/report-error';
import { track } from '#libs/analytics/server/track';
import { createAuthClient } from '#libs/supabase-auth/server/client';
import { clearSessionCookies } from '#libs/supabase-auth/server/session-cookies';
import { toCurrentUser } from './current-user';
import { reportBreakage } from './report-breakage';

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
