import { useSessionApi } from '#features/accounts/client/useSessionApi';
import { useCurrentUser } from '#features/accounts/client/useCurrentUser';
import { isRefusal } from '#libs/http/client/is-refusal';
import { syncOtherTabs } from '#libs/tabs/client/sync-tabs';
import { statusCodeOf } from '#libs/http/client/status-code';
import { createEncryptionKey } from '#libs/encryption/shared/create-key';
import { ENCRYPTION_KEY_HEADER } from '#libs/encryption/shared/key-header';
import type { KeyReplacement } from '../shared/replacement';
import {
  readPendingKey,
  removePendingKey,
  writePendingKey,
} from './pending-key';
import { forgetKey, forgetReplacedKey } from './remembered-key';

export function useEncryptionKey() {
  const api = useSessionApi();
  const toast = useToast();
  const currentUser = useCurrentUser();
  const userId = currentUser.value?.id ?? '';
  // The key made here; held for this visit, like a new token.
  const newKey = ref<string>();
  // Still in storage, since the server has not confirmed it.
  const isUnconfirmed = ref(false);
  const isBusy = ref(false);
  let isGone = false;
  onScopeDispose(() => (isGone = true));

  // Shows a stored key, and forgets it once the server says it is in use.
  function settle(key: string, isCurrent: boolean) {
    newKey.value = key;
    isUnconfirmed.value = !isCurrent;
    if (!isCurrent) return;

    forgetReplacedKey(userId, key);
    // After leaving nobody sees it, so it waits for the next visit.
    if (!isGone) removePendingKey(userId);
  }

  const { data, error, refresh } = useAsyncData(
    'encryption-key',
    async () => {
      const stored = readPendingKey(userId);
      try {
        const state = await api('/api/encryption-key', {
          headers: stored ? { [ENCRYPTION_KEY_HEADER]: stored } : {},
        });
        if (stored) settle(stored, state.isCurrent);

        return state;
      } catch (failure) {
        if (stored) settle(stored, false);
        throw failure;
      }
    },
    { server: false }
  );

  // Without a key that is stored first, the server is not asked for anything.
  async function save(replaces?: KeyReplacement) {
    const previous = readPendingKey(userId);
    // An unconfirmed key may be the one in use, so it is sent again.
    const key = previous ?? createEncryptionKey();
    if (!writePendingKey(userId, key)) {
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
    } catch (failure) {
      const status = statusCodeOf(failure);
      // Only a refusal says for sure that this request changed nothing.
      if (typeof status === 'number' && status < 500) {
        if (!previous) removePendingKey(userId);
        if (
          isRefusal(failure, 'wrong_key') &&
          replaces &&
          'currentKey' in replaces
        ) {
          forgetKey(userId, replaces.currentKey);
        }
        if (!isGone && currentUser.value) {
          toast.add({
            title: isRefusal(failure, 'wrong_key')
              ? 'That is not your current key. Nothing changed.'
              : 'Saving the key failed. Reload the page and try again.',
            color: 'error',
          });
        }
        isBusy.value = false;
        return false;
      }
    }
    // Before leaving is checked, so that the old key is dropped either way.
    if (isConfirmed) forgetReplacedKey(userId, key);
    if (isConfirmed && replaces) syncOtherTabs();
    if (isGone || !currentUser.value) return false;

    newKey.value = key;
    isUnconfirmed.value = !isConfirmed;
    // Still busy, so the old state offers no click; may find the server took it.
    await refresh();
    // The status check may fail after the server has already said yes.
    if (isConfirmed) isUnconfirmed.value = false;
    isBusy.value = false;
    if (isUnconfirmed.value) {
      toast.add({ title: 'Could not confirm the new key.', color: 'error' });
    } else if (replaces) {
      // Already asked above when the POST answered.
      if (!isConfirmed) syncOtherTabs();
      // A first key is part of setting up, which the token's toast confirms.
      toast.add({ title: 'Key replaced ✓' });
    }

    // False after leaving, so that nothing more is made where nobody sees it.
    return !isGone;
  }

  return {
    state: data,
    error,
    newKey,
    isUnconfirmed,
    isBusy,
    save,
  };
}
