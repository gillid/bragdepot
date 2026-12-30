import { createHash, timingSafeEqual } from 'node:crypto';
import { createError, getHeader, type H3Event } from 'h3';
import { useTestAccountEnv } from '#libs/env/server/test-accounts';
import { reportError } from '#libs/analytics/server/report-error';

const digest = (value: string) => createHash('sha256').update(value).digest();

// Every refusal is the same 404, which says nothing about why.
export function requireTestAccess(event: H3Event) {
  const { E2E_KEY: key, VERCEL_ENV: runtime } = useTestAccountEnv();
  if (!key) throw createError({ statusCode: 404 });

  const build = useRuntimeConfig(event).public.environment;
  if (runtime === 'production' || build === 'production') {
    reportError(event, new Error('E2E_KEY is set on production'));
    throw createError({ statusCode: 404 });
  }

  const sent = getHeader(event, 'x-e2e-key') ?? '';
  if (!timingSafeEqual(digest(sent), digest(key))) {
    throw createError({ statusCode: 404 });
  }
}
