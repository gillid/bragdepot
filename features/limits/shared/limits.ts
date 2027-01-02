// A call burst, refilled one call at a time.
export const BURST_CALLS = 10;
export const BURST_REFILL_SECONDS = 6;

export const WEEKLY_PUSHES = 200;

// Of an entry's text fields together.
export const MAX_ENTRY_LENGTH = 1_000;

// Of a push's notes. Longer ones made the model write entries over their own limit.
export const MAX_NOTES_LENGTH = 1_000;

// Of encrypted entries as stored, low enough that an export can be restored.
export const MAX_STORAGE_BYTES = 3_000_000;
export const STORAGE_LIMIT_LABEL = `${MAX_STORAGE_BYTES / 1_000_000} MB`;

// Restore takes the file in one request; kept under the 4.5 MB at which Vercel stops bodies.
export const MAX_RESTORE_BYTES = 4_000_000;
