import type { H3Event } from 'h3';
import { requireShownAccount } from '#features/accounts/server/require-shown-account';
import { openEncryptionKey } from '#features/encryption-keys/server/encryption-key';
import {
  requireShortEntry,
  storageFull,
  takeCall,
} from '#features/limits/server/limits';
import { track } from '#libs/analytics/server/track';
import { hashEncryptionKey } from '#libs/encryption/server/encryption-key';
import { Refusal } from '#libs/http/server/refusal';
import type { EntryContent } from '../shared/content';
import { replaceEntry } from './queries';
import { sealEntry } from './seal';
import { trackEntryRefusal } from './track-entry-refusal';

// Keeps the entry's id and date: it is the same achievement, told better.
export function updateEntry(
  event: H3Event,
  userId: string,
  keyText: string | undefined,
  // `userId` is the account the page shows.
  {
    userId: shownUserId,
    entryId,
    content,
  }: { userId: string; entryId: string; content: EntryContent }
) {
  return trackEntryRefusal(event, userId, 'update', async () => {
    requireShownAccount(userId, shownUserId);
    await takeCall(userId);
    const key = await openEncryptionKey(userId, keyText);
    requireShortEntry(content);
    const payload = sealEntry(key, { userId, entryId }, content);
    const saved = await replaceEntry(userId, hashEncryptionKey(key), {
      id: entryId,
      payload,
    });
    if (saved === 'storage_full') throw storageFull();
    if (saved === 'wrong_key') {
      throw new Refusal(
        'wrong_key',
        'The key was replaced during the edit. Nothing was changed.',
        403
      );
    }
    if (saved === 'not_found') {
      throw new Refusal('entry_not_found', 'No such entry.', 404);
    }
    track(event, 'entry_updated', {}, userId);
  });
}
