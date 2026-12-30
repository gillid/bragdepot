import { randomUUID } from 'node:crypto';
import type { H3Event } from 'h3';
import { requireShownAccount } from '#features/accounts/server/require-shown-account';
import { openEncryptionKey } from '#features/encryption-keys/server/encryption-key';
import {
  requireShortEntry,
  requireStorageFits,
  takeCall,
} from '#features/limits/server/limits';
import { insertUsage } from '#features/limits/server/queries';
import { track } from '#libs/analytics/server/track';
import { hashEncryptionKey } from '#libs/encryption/server/encryption-key';
import { Refusal } from '#libs/http/server/refusal';
import type { Backup } from './backup-schema';
import { replaceEntries } from './queries';
import { sealEntry } from './seal';
import { trackBackupRefusal } from './track-backup-refusal';

// Replaces every entry, so repeating it after a lost answer changes nothing.
export function restoreBackup(
  event: H3Event,
  userId: string,
  keyText: string | undefined,
  // `userId` is the account the page shows.
  { userId: shownUserId, backup }: { userId: string; backup: Backup }
) {
  return trackBackupRefusal(event, userId, 'restore', async () => {
    requireShownAccount(userId, shownUserId);
    await takeCall(userId);
    const key = await openEncryptionKey(userId, keyText);
    backup.entries.forEach(requireShortEntry);
    const restored = backup.entries.map((entry) => {
      const { createdAt, editedAt, ...content } = entry;
      const id = randomUUID();
      const payload = sealEntry(key, { userId, entryId: id }, content);

      return {
        id,
        payload,
        createdAt: new Date(createdAt),
        editedAt: editedAt ? new Date(editedAt) : undefined,
      };
    });
    requireStorageFits(
      restored.reduce((sum, { payload }) => sum + payload.length, 0)
    );
    if (!(await replaceEntries(userId, hashEncryptionKey(key), restored))) {
      throw new Refusal(
        'wrong_key',
        'The key was replaced during the restore. Nothing was changed.',
        403
      );
    }
    await insertUsage(userId, 'restore');
    track(event, 'backup_restored', { entries: restored.length }, userId);
  });
}
