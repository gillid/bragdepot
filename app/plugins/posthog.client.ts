// Bundled so no script is fetched from PostHog at runtime.
import 'posthog-js/dist/exception-autocapture';
import 'posthog-js/dist/web-vitals';
import { useCurrentUser } from '#features/accounts/client/useCurrentUser';
import posthog from 'posthog-js';
import { needsIdentityReset } from '#libs/analytics/client/identity-reset';
import { clientOptions } from '#libs/analytics/client/posthog-options';

// Runs before the module's plugin, so scrubbing covers events sent during init.
export default defineNuxtPlugin({
  name: 'posthog-scrubbed',
  enforce: 'pre',
  setup(nuxtApp) {
    const config = useRuntimeConfig().public;
    if (!config.posthog.publicKey) return;

    const user = useCurrentUser();

    posthog.init(config.posthog.publicKey, {
      ...clientOptions(config.environment),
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
        const storedId: unknown = posthog.get_property('$user_id');
        if (needsIdentityReset(id, previousId, storedId)) posthog.reset();
        if (id) posthog.identify(id);
      },
      { immediate: true }
    );

    return { provide: { posthog: () => posthog } };
  },
});
