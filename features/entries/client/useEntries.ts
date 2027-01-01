import { useSessionApi } from '#features/accounts/client/useSessionApi';
import { ENCRYPTION_KEY_HEADER } from '#libs/encryption/shared/key-header';
import type { EntryContent } from '../shared/content';
import type { Entry } from '../shared/entry';
import { useKeyedRequest } from './useKeyedRequest';

export function useEntries() {
  const api = useSessionApi();
  const send = useKeyedRequest();
  // Decrypted, so held by the page only, and gone when it is left.
  const entries = shallowRef<Entry[]>();
  // The key the entries were opened with, which changes to them are sent with.
  let openedWith = '';

  const headers = (key: string) => ({ [ENCRYPTION_KEY_HEADER]: key });

  async function load(key: string) {
    await send(
      key,
      () => 'Loading failed. Try again.',
      async () => {
        entries.value = await api('/api/entries', {
          headers: headers(key),
          // A refusal would be sent, and counted, a second time.
          retry: 0,
        });
        openedWith = key;
      }
    );
  }

  function update(id: string, content: EntryContent) {
    return send(
      openedWith,
      () => 'Saving failed. Try again.',
      async (userId) => {
        await api(`/api/entries/${id}`, {
          method: 'PATCH',
          headers: headers(openedWith),
          body: { userId, content },
        });
        entries.value = entries.value?.map((entry) =>
          entry.id === id
            ? { id, createdAt: entry.createdAt, ...content }
            : entry
        );
      }
    );
  }

  function remove(id: string) {
    return send(
      openedWith,
      () => 'Deletion failed. Try again.',
      async (userId) => {
        await api(`/api/entries/${id}`, {
          method: 'DELETE',
          headers: headers(openedWith),
          body: { userId },
        });
        entries.value = entries.value?.filter((entry) => entry.id !== id);
      }
    );
  }

  // What there is to unlock, asked without a key. A failed check asks for the key.
  async function findObstacle() {
    try {
      if (!(await api('/api/encryption-key')).exists) return 'no-key';
      if (!(await api('/api/entries/count')).count) return 'no-entries';
    } catch {
      return undefined;
    }
  }

  return { entries, load, findObstacle, update, remove };
}
