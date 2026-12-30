import type { H3Event } from 'h3';
import { openEncryptionKey } from '#features/encryption-keys/server/encryption-key';
import { takeCall } from '#features/limits/server/limits';
import { insertUsage } from '#features/limits/server/queries';
import { track } from '#libs/analytics/server/track';
import { BACKUP_FORMAT, BACKUP_VERSION } from '../shared/backup';
import type { Backup } from './backup-schema';
import { readOpenEntries } from './read-entries';
import { trackBackupRefusal } from './track-backup-refusal';

export function exportBackup(
  event: H3Event,
  userId: string,
  keyText: string | undefined,
  via: 'web' | 'agent'
): Promise<Backup> {
  return trackBackupRefusal(event, userId, 'export', async () => {
    await takeCall(userId);
    const key = await openEncryptionKey(userId, keyText);
    const found = await readOpenEntries(userId, key);
    await insertUsage(userId, 'export');
    track(event, 'backup_exported', { via, entries: found.length }, userId);

    return {
      format: BACKUP_FORMAT,
      version: BACKUP_VERSION,
      exportedAt: new Date().toISOString(),
      // Without ids: a restore gives each entry a new one.
      entries: found.map(({ id: _, ...entry }) => entry),
    };
  });
}
