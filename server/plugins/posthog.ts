import { getPostHogServerClient } from '@posthog/nuxt/server';
import { scrubProperties } from '#shared/analytics/scrub';

export default defineNitroPlugin((nitroApp) => {
  const { environment } = useRuntimeConfig().public;

  const addScrubbing = () => {
    const client = getPostHogServerClient();
    if (!client) return;
    client.options.beforeSend = (event) =>
      event && {
        ...event,
        properties: {
          ...scrubProperties(event.properties ?? {}),
          environment,
        },
      };
  };

  // The module's plugin may start after this one, so apply again per request.
  addScrubbing();
  nitroApp.hooks.hook('request', addScrubbing);
});
