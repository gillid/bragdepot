import type { KeyReplacement } from '#shared/encryption/replacement';

export function useEncryptionKey() {
  const api = useApi();
  const toast = useToast();
  const currentUser = useCurrentUser();
  // The key in use since this visit; held in the component only, like a new token.
  const newKey = ref<string>();
  // The answer was lost, so the server may or may not have taken the key.
  const isUnconfirmed = ref(false);
  const isBusy = ref(false);
  let isGone = false;
  onScopeDispose(() => (isGone = true));

  const { data, error, refresh } = useAsyncData(
    'encryption-key',
    () => api('/api/encryption-key'),
    { server: false }
  );

  async function save(key: string, replaces?: KeyReplacement) {
    isBusy.value = true;
    try {
      await api('/api/encryption-key', {
        method: 'POST',
        body: { userId: currentUser.value?.id, key, replaces },
      });
      if (isGone) return false;
      isUnconfirmed.value = false;
      // A first key is part of setting up, which the token's toast confirms.
      if (replaces) toast.add({ title: 'Key replaced ✓' });
    } catch (failure) {
      if (isGone || !currentUser.value) return false;
      const status = statusCodeOf(failure);
      // Only a refusal says for sure that nothing changed. Otherwise the key must not be lost.
      if (typeof status === 'number' && status < 500) {
        toast.add({
          title:
            status === 403
              ? 'That is not your current key. Nothing changed.'
              : 'Saving the key failed. Reload the page and try again.',
          color: 'error',
        });
        isBusy.value = false;
        return false;
      }
      isUnconfirmed.value = true;
      toast.add({ title: 'Could not confirm the new key.', color: 'error' });
    }
    newKey.value = key;
    // Still busy, so that the old state offers no second click.
    await refresh();
    isBusy.value = false;

    // False after leaving, so that nothing more is made where nobody sees it.
    return !isGone;
  }

  return { state: data, error, newKey, isUnconfirmed, isBusy, save };
}
