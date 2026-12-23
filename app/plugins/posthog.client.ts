// Bundled so no script is fetched from PostHog at runtime.
import 'posthog-js/dist/exception-autocapture';
import 'posthog-js/dist/tracing-headers';
import 'posthog-js/dist/web-vitals';
import posthog from 'posthog-js';
import { clientOptions } from '~/utils/posthog-options';

// Runs before the module's plugin, so scrubbing covers events sent during init.
export default defineNuxtPlugin({
  name: 'posthog-scrubbed',
  enforce: 'pre',
  setup(nuxtApp) {
    const config = useRuntimeConfig().public;
    if (!config.posthog.publicKey) return;

    posthog.init(config.posthog.publicKey, {
      ...clientOptions(config.environment, window.location.hostname),
      // Same origin, see server/api/ev.
      api_host: '/api/ev',
      ui_host: 'https://eu.posthog.com',
    });
    nuxtApp.hook('vue:error', (error) => {
      posthog.captureException(error);
    });

    const user = useCurrentUser();
    watch(
      () => user.value?.id,
      (id, previousId) => {
        // The identity outlives a reload, so a logout may only show as no user.
        const stale = posthog.get_property('$user_state') === 'identified';
        if (previousId || (!id && stale)) posthog.reset();
        if (id) posthog.identify(id);
      },
      { immediate: true }
    );

    return { provide: { posthog: () => posthog } };
  },
});
