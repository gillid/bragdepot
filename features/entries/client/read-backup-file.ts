import { BACKUP_FORMAT } from '../shared/backup';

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
      return undefined;
    }

    return { backup, count: backup.entries.length };
  } catch {
    return undefined;
  }
}
