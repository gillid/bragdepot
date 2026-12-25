import { getPostHogServerClient } from '@posthog/nuxt/server';
import type { H3Event } from 'h3';
import type { AnalyticsEvents } from '#shared/analytics/events';
import { analyticsIdentity } from './identity';

export function track<Name extends keyof AnalyticsEvents>(
  event: H3Event,
  name: Name,
  properties: AnalyticsEvents[Name],
  userId?: string
) {
  const client = getPostHogServerClient();
  if (!client) return;

  const { distinctId, sessionId } = analyticsIdentity(event);
  const account = userId ?? event.context.user?.id;
  const delivery = client
    .captureImmediate({
      distinctId: account ?? distinctId,
      event: name,
      properties: {
        ...properties,
        $session_id: sessionId,
        // Otherwise every anonymous id would become a person.
        ...(!account && { $process_person_profile: false }),
      },
    })
    .catch(() => {});
  event.waitUntil(delivery);
}
