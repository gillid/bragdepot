import type { H3Event } from 'h3';
import { requireShownAccount } from '#features/accounts/server/require-shown-account';
import { openEncryptionKey } from '#features/encryption-keys/server/encryption-key';
import { takeCall } from '#features/limits/server/limits';
import { track } from '#libs/analytics/server/track';
import { removeEntry } from './queries';
import { trackEntryRefusal } from './track-entry-refusal';

// Succeeds for an entry that is already gone, so that it is safe to repeat.
export function deleteEntry(
  event: H3Event,
  userId: string,
  keyText: string | undefined,
  // `userId` is the account the page shows.
  { userId: shownUserId, entryId }: { userId: string; entryId: string }
) {
  return trackEntryRefusal(event, userId, 'delete', async () => {
    requireShownAccount(userId, shownUserId);
    await takeCall(userId);
    await openEncryptionKey(userId, keyText);
    if (await removeEntry(userId, entryId)) {
      track(event, 'entry_deleted', {}, userId);
    }
  });
}
