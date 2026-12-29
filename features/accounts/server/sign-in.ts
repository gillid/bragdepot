import type { H3Event } from 'h3';
import { REFUSAL_CAUSES } from '#libs/analytics/server/events';
import { track } from '#libs/analytics/server/track';
import { createAuthClient } from '#libs/supabase-auth/server/client';
import { recordAccount } from './account';
import { reportBreakage } from './report-breakage';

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
  await recordAccount(event, data.user.id);

  return data.user.id;
}
