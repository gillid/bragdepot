// For the app's own API. The server refreshes the session itself, so a 401 means logging in again.
export function useApi() {
  const currentUser = useCurrentUser();

  return $fetch.create({
    async onResponseError({ response }) {
      if (response.status !== 401) return;

      currentUser.value = null;
      await navigateTo('/auth?error=session');
    },
  });
}
