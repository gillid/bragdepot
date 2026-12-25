import { getRequestHeader, type H3Event } from 'h3';
import { z } from 'zod';
import { readVisitorId } from './visitor';

const sdkId = z.uuid().optional().catch(undefined);

// Header and cookie are client controlled, so for analytics only.
export function analyticsIdentity(event: H3Event | undefined) {
  if (!event) return { distinctId: 'server', sessionId: undefined };

  return {
    distinctId:
      event.context.user?.id ??
      sdkId.parse(getRequestHeader(event, 'x-posthog-distinct-id')) ??
      readVisitorId(event) ??
      'server',
    sessionId: sdkId.parse(getRequestHeader(event, 'x-posthog-session-id')),
  };
}
