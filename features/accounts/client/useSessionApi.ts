import { syncOtherTabs } from '#libs/tabs/client/sync-tabs';
import { useCurrentUser } from './useCurrentUser';

// The server refreshes the session itself, so a 401 means logging in again.
export function useSessionApi() {
  const currentUser = useCurrentUser();

  return $fetch.create({
    onRequest() {
      // A server-side request carries no cookies, so it would always get a 401.
      if (import.meta.server) throw new Error('useSessionApi is browser only');
    },
    async onResponseError({ response }) {
      if (response.status !== 401) return;

      currentUser.value = null;
      syncOtherTabs();
      await navigateTo('/auth?error=session');
    },
  });
}
