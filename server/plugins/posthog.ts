import { getPostHogServerClient } from '@posthog/nuxt/server';
import { scrubProperties } from '#shared/analytics/scrub';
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

    // Sent by the browser SDK; client controlled, so for analytics only.
    const visitor = event && getRequestHeader(event, 'x-posthog-distinct-id');
    const session = event && getRequestHeader(event, 'x-posthog-session-id');
    const delivery = client
      .captureExceptionImmediate(error.cause ?? error, {
        distinctId: visitor,
        properties: {
          $session_id: session,
          path: event?.path,
          method: event?.method,
        },
      })
      .catch(() => {});
    event?.waitUntil(delivery);
  });
});
