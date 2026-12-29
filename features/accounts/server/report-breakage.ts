import type { AuthError } from '@supabase/supabase-js';
import type { H3Event } from 'h3';
import { reportError } from '#libs/analytics/server/report-error';

// Other 4xx answers are ordinary ends of a session or sign-in; a rejected key or rate limit is not.
export function reportBreakage(event: H3Event, error: AuthError | null) {
  if (!error) return false;

  const status = error.status ?? 0;
  const isBreakage =
    status === 0 || status === 401 || status === 429 || status >= 500;
  if (isBreakage) reportError(event, error);

  return isBreakage;
}
