import { useSessionApi } from '#features/accounts/client/useSessionApi';
import { useCurrentUser } from '#features/accounts/client/useCurrentUser';
import { isRefusal } from '#libs/http/client/is-refusal';

export function useAccessToken() {
  const api = useSessionApi();
  const toast = useToast();
  const currentUser = useCurrentUser();
  // Held in the component only: not in useState, which would outlive the page.
  const newToken = ref<string>();
  const isBusy = ref(false);
  let isGone = false;
  onScopeDispose(() => (isGone = true));

  // Client only, because the server-side render carries no cookies to the API.
  const { data, error, refresh } = useAsyncData(
    'access-token',
    () => api('/api/access-token'),
    { server: false }
  );

  async function generate() {
    isBusy.value = true;
    newToken.value = undefined;
    try {
      const { token } = await api('/api/access-token', {
        method: 'POST',
        body: {
          userId: currentUser.value?.id,
          replace: Boolean(data.value?.exists),
        },
      });
      // Nobody is left to see it, and a late refresh would keep stale state for the next visit.
      if (isGone) return;
      newToken.value = token;
      toast.add({ title: 'Token generated ✓' });
    } catch (failure) {
      // Cleared by useSessionApi when the session has ended, and it has already moved on.
      if (isGone || !currentUser.value) return;
      toast.add({
        // Reloading would drop a new key still on screen, so only a stale page is told to.
        title: isRefusal(failure, 'account_changed', 'page_out_of_date')
          ? 'Token generation failed. Reload the page and try again.'
          : 'Token generation failed. Try again.',
        color: 'error',
      });
    }
    // Still busy, so that the old state offers no second click.
    await refresh();
    isBusy.value = false;
  }

  return { state: data, error, newToken, isBusy, generate };
}
