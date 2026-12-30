import { useCurrentUser } from '#features/accounts/client/useCurrentUser';
import { forgetKeysOfOthers } from '#features/encryption-keys/client/remembered-key';

// Logging out, however it happens, shows here as the user changing.
export default defineNuxtPlugin(() => {
  const user = useCurrentUser();

  watch(() => user.value?.id, forgetKeysOfOthers, { immediate: true });
});
