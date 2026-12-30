import { MAX_RESTORE_BYTES } from '#features/limits/shared/limits';
import { BACKUP_FORMAT } from '../shared/backup';

const NOT_A_BACKUP = { problem: 'Not a BragDepot backup.' };

// Only enough to say what would be restored: the server validates the whole file.
export async function readBackupFile(file: File) {
  try {
    const backup: unknown = JSON.parse(await file.text());
    if (
      typeof backup !== 'object' ||
      backup === null ||
      !('format' in backup) ||
      backup.format !== BACKUP_FORMAT ||
      !('entries' in backup) ||
      !Array.isArray(backup.entries)
    ) {
      return NOT_A_BACKUP;
    }
    // Compacted, as it is sent, so that indentation does not count.
    if (new Blob([JSON.stringify(backup)]).size > MAX_RESTORE_BYTES) {
      return { problem: 'Too large to restore.' };
    }

    return { backup, count: backup.entries.length };
  } catch {
    return NOT_A_BACKUP;
  }
}
