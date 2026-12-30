export const BACKUP_FORMAT = 'bragdepot-backup';
export const BACKUP_VERSION = 1;
export const BACKUP_FILENAME = 'bragdepot-backup.json';

// Restore takes the file in one request, and Vercel stops bodies at 4.5 MB.
export const MAX_RESTORE_BYTES = 4_500_000;
