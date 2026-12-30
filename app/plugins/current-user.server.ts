import { useCurrentUser } from '#features/accounts/client/useCurrentUser';
import { useIsUserUnknown } from '#features/accounts/client/useIsUserUnknown';

export default defineNuxtPlugin({
  name: 'current-user',
  enforce: 'pre',
  setup() {
    const context = useRequestEvent()?.context;
    useCurrentUser().value = context?.user ?? null;
    useIsUserUnknown().value = Boolean(context?.authUnavailable);
  },
});
