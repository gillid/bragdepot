import { getRequestHeader, type H3Event } from 'h3';
import { readVisitorId } from './visitor';

// Header and cookie are client controlled, so for analytics only.
export function analyticsIdentity(event: H3Event | undefined) {
  if (!event) return { distinctId: 'server', sessionId: undefined };

  return {
    distinctId:
      event.context.user?.id ??
      (getRequestHeader(event, 'x-posthog-distinct-id') ||
        readVisitorId(event) ||
        'server'),
    sessionId: getRequestHeader(event, 'x-posthog-session-id'),
  };
}
