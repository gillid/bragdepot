import { createEncryptionKey } from '#shared/encryption/create-key';
import type { KeyReplacement } from '#shared/encryption/replacement';

export function useEncryptionKey() {
  const api = useApi();
  const toast = useToast();
  const currentUser = useCurrentUser();
  const userId = currentUser.value?.id ?? '';
  // The key made in this browser and shown here.
  const made = ref<PendingKey>();
  const newKey = computed(() => made.value?.key);
  const isUnconfirmed = computed(() => made.value?.isConfirmed === false);
  const isBusy = ref(false);
  let isGone = false;
  onScopeDispose(() => (isGone = true));

  // Matches the stored key with what the server says about it.
  function settle(stored: PendingKey, isCurrent: boolean) {
    if (!isCurrent && stored.isConfirmed) {
      // It was in use once, so it has been replaced since.
      removePendingKey(userId);
      made.value = undefined;
      return;
    }
    if (isCurrent && !stored.isConfirmed) {
      made.value = { key: stored.key, isConfirmed: true };
      writePendingKey(userId, made.value);
      return;
    }
    made.value = stored;
  }

  const { data, error, refresh } = useAsyncData(
    'encryption-key',
    async () => {
      const stored = readPendingKey(userId);
      try {
        const state = await api('/api/encryption-key', {
          headers: stored ? { 'bragdepot-key': stored.key } : {},
        });
        if (stored) settle(stored, state.isCurrent);

        return state;
      } catch (failure) {
        if (stored) made.value = stored;
        throw failure;
      }
    },
    { server: false }
  );

  // Without a key that is stored first, the server is not asked for anything.
  async function save(replaces?: KeyReplacement) {
    const previous = readPendingKey(userId);
    // An unconfirmed key may be the one in use, so it is sent again.
    const key =
      previous?.isConfirmed === false ? previous.key : createEncryptionKey();
    if (!writePendingKey(userId, { key, isConfirmed: false })) {
      toast.add({
        title: 'This browser blocks storage. Nothing changed.',
        color: 'error',
      });
      return false;
    }

    isBusy.value = true;
    let isConfirmed = false;
    try {
      await api('/api/encryption-key', {
        method: 'POST',
        body: { userId: currentUser.value?.id, key, replaces },
      });
      isConfirmed = true;
      writePendingKey(userId, { key, isConfirmed });
    } catch (failure) {
      const status = statusCodeOf(failure);
      // Only a refusal says for sure that this request changed nothing.
      if (typeof status === 'number' && status < 500) {
        if (previous) writePendingKey(userId, previous);
        else removePendingKey(userId);
        if (!isGone && currentUser.value) {
          toast.add({
            title:
              status === 403
                ? 'That is not your current key. Nothing changed.'
                : 'Saving the key failed. Reload the page and try again.',
            color: 'error',
          });
        }
        isBusy.value = false;
        return false;
      }
    }
    if (isGone || !currentUser.value) return false;

    made.value = { key, isConfirmed };
    // Still busy, so that the old state offers no second click. May also find
    // that the server took a key whose answer was lost.
    await refresh();
    isBusy.value = false;
    if (isUnconfirmed.value) {
      toast.add({ title: 'Could not confirm the new key.', color: 'error' });
    } else if (replaces) {
      // A first key is part of setting up, which the token's toast confirms.
      toast.add({ title: 'Key replaced ✓' });
    }

    // False after leaving, so that nothing more is made where nobody sees it.
    return !isGone;
  }

  // Once copied, the browser has no reason to hold on to it.
  function markCopied() {
    if (made.value?.isConfirmed) removePendingKey(userId);
  }

  return {
    state: data,
    error,
    newKey,
    isUnconfirmed,
    isBusy,
    save,
    markCopied,
  };
}
