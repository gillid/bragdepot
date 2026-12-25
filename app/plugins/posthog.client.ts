// Bundled so no script is fetched from PostHog at runtime.
import 'posthog-js/dist/exception-autocapture';
import 'posthog-js/dist/tracing-headers';
import 'posthog-js/dist/web-vitals';
import posthog from 'posthog-js';
import { visitorIdIn } from '#shared/analytics/visitor';
import { clientOptions } from '~/utils/posthog-options';

// Runs before the module's plugin, so scrubbing covers events sent during init.
export default defineNuxtPlugin({
  name: 'posthog-scrubbed',
  enforce: 'pre',
  setup(nuxtApp) {
    const config = useRuntimeConfig().public;
    if (!config.posthog.publicKey) return;

    const user = useCurrentUser();
    // Read from the document each time: logging out changes it behind Nuxt's back.
    const readVisitorId = () => visitorIdIn(document.cookie);

    posthog.init(config.posthog.publicKey, {
      ...clientOptions(
        config.environment,
        window.location.hostname,
        user.value ? undefined : readVisitorId()
      ),
      // Same origin, see server/api/ev.
      api_host: '/api/ev',
      ui_host: 'https://eu.posthog.com',
    });
    nuxtApp.hook('vue:error', (error) => {
      posthog.captureException(error);
    });

    watch(
      () => user.value?.id,
      (id, previousId) => {
        // The identity outlives a reload, so a logout may only show as no user.
        // Not `$user_state`, which the bootstrap above has already set to anonymous.
        const stale = Boolean(posthog.get_property('$user_id'));
        if (previousId || (!id && stale)) {
          // Logging out issued a new visitor id.
          const distinctID = readVisitorId();
          posthog.reset(
            distinctID
              ? { bootstrap: { distinctID, isIdentifiedID: false } }
              : undefined
          );
        }
        if (id) posthog.identify(id);
      },
      { immediate: true }
    );

    return { provide: { posthog: () => posthog } };
  },
});
