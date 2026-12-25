import { getPostHogServerClient } from '@posthog/nuxt/server';
import { scrubProperties } from '#shared/analytics/scrub';
import { analyticsIdentity } from '../analytics/identity';
import { isServerFailure } from '../utils/server-failure';

export default defineNitroPlugin((nitroApp) => {
  const client = getPostHogServerClient();
  if (!client) return;

  const { environment } = useRuntimeConfig().public;
  client.options.beforeSend = (message) =>
    message && {
      ...message,
      properties: {
        ...scrubProperties(message.properties ?? {}),
        environment,
      },
    };

  nitroApp.hooks.hook('error', (error, { event }) => {
    if (!isServerFailure(error)) return;

    const { distinctId, sessionId, isAccount } = analyticsIdentity(event);
    const delivery = client
      .captureExceptionImmediate(error.cause ?? error, {
        distinctId,
        properties: {
          $session_id: sessionId,
          ...(!isAccount && { $process_person_profile: false }),
          path: event?.path,
          method: event?.method,
        },
      })
      .catch(() => {});
    event?.waitUntil(delivery);
  });
});
