import { useCurrentUser } from '#features/accounts/client/useCurrentUser';
import {
  forgetKey,
  rememberKey,
} from '#features/encryption-keys/client/remembered-key';
import { isRefusal } from '#libs/http/client/is-refusal';
import { backupFailureTitle, WRONG_KEY_TITLE } from './backup-failure-title';

// A header takes no other characters, such as an invisible one pasted along.
const SENDABLE = /^[!-~]+$/;

// A request sent with a typed key. False when it failed, which has been said.
export function useKeyedRequest() {
  const currentUser = useCurrentUser();
  const toast = useToast();

  return async function send(
    key: string,
    fallbackTitle: (error: unknown) => string,
    request: (userId: string) => Promise<void>
  ) {
    if (!SENDABLE.test(key)) {
      toast.add({ title: WRONG_KEY_TITLE, color: 'error' });
      return false;
    }
    const userId = currentUser.value?.id ?? '';
    try {
      await request(userId);
    } catch (error) {
      if (isRefusal(error, 'wrong_key')) forgetKey(userId, key);
      // Cleared by useSessionApi when the session has ended, and it has already moved on.
      if (currentUser.value) {
        const title = backupFailureTitle(error, fallbackTitle(error));
        toast.add({ title, color: 'error' });
      }
      return false;
    }
    // Not after a logout during the request, which has already cleared the keys.
    if (currentUser.value?.id === userId) rememberKey(userId, key);

    return true;
  };
}
