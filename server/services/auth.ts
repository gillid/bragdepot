import { isAuthRetryableFetchError } from '@supabase/supabase-js';
import type { H3Event } from 'h3';
import { createAuthClient } from '../auth/client';
import { toCurrentUser } from '../auth/current-user';
import { reportError } from '../utils/report-error';

// An expired or revoked session is ordinary; an unreachable Auth server is not.
function reportOutage(event: H3Event, error: unknown) {
  if (isAuthRetryableFetchError(error)) reportError(event, error);
}

export async function getCurrentUser(event: H3Event) {
  try {
    const { data, error } = await createAuthClient(event).auth.getClaims();
    reportOutage(event, error);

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
    await createAuthClient(event).auth.exchangeCodeForSession(code);
  if (error) reportError(event, error);

  return !error;
}

export async function signOut(event: H3Event) {
  // Local scope: other devices stay signed in. The cookies go even if Auth is down.
  const { error } = await createAuthClient(event).auth.signOut({
    scope: 'local',
  });
  reportOutage(event, error);
}
