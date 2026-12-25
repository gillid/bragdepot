import { defineEventHandler, getRequestHeader, type H3Event } from 'h3';
import {
  dropVisitorId,
  issueVisitorId,
  readVisitorId,
} from '../analytics/visitor';

const isPageLoad = (event: H3Event) =>
  event.method === 'GET' &&
  !event.path.startsWith('/api/') &&
  // Nuxt renders an error page through a second, internal request.
  !event.path.startsWith('/__nuxt_error') &&
  Boolean(getRequestHeader(event, 'accept')?.includes('text/html'));

// Runs after auth.ts (file name order), which says who is signed in.
export default defineEventHandler((event) => {
  if (!useRuntimeConfig(event).public.posthog.publicKey) return;
  if (!isPageLoad(event)) return;

  // Signing in merges this id into the account, so it must not be used again.
  if (event.context.user) dropVisitorId(event);
  // Issued again on every visit, so a returning visitor's cookie never expires.
  else issueVisitorId(event, readVisitorId(event));
});
