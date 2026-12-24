import type { H3Event } from 'h3';
import { createAuthClient } from '../auth/client';
import { toCurrentUser } from '../auth/current-user';
import { hasSessionCookie } from '../auth/session-cookie';

export async function getCurrentUser(event: H3Event) {
  // Anonymous visits need no Supabase client and no auth configuration.
  if (!hasSessionCookie(Object.keys(parseCookies(event)))) return undefined;

  const { data } = await createAuthClient(event).auth.getClaims();

  return toCurrentUser(data?.claims);
}

export async function startGithubSignIn(event: H3Event, callbackUrl: string) {
  const { data, error } = await createAuthClient(event).auth.signInWithOAuth({
    provider: 'github',
    options: { redirectTo: callbackUrl },
  });
  if (error) throw error;

  return data.url;
}

export async function completeSignIn(event: H3Event, code: string) {
  const { error } =
    await createAuthClient(event).auth.exchangeCodeForSession(code);

  return !error;
}

export async function signOut(event: H3Event) {
  // Local scope: logging out here leaves other devices signed in.
  await createAuthClient(event).auth.signOut({ scope: 'local' });
}
