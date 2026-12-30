// A call burst, refilled one call at a time.
export const BURST_CALLS = 10;
export const BURST_REFILL_SECONDS = 6;

export const WEEKLY_PUSHES = 200;

export const MAX_NOTES_LENGTH = 4_000;

// Of encrypted entries as stored, low enough that every export can be restored.
export const MAX_STORAGE_BYTES = 3_000_000;
export const STORAGE_LIMIT_LABEL = `${MAX_STORAGE_BYTES / 1_000_000} MB`;

// Restore takes the file in one request, and Vercel stops bodies at 4.5 MB.
export const MAX_RESTORE_BYTES = 4_500_000;
