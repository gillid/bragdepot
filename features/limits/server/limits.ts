import type { Transaction } from '#libs/db/server/transaction';
import { Refusal } from '#libs/http/server/refusal';
import {
  BURST_CALLS,
  BURST_REFILL_SECONDS,
  MAX_ENTRY_LENGTH,
  MAX_NOTES_LENGTH,
  MAX_STORAGE_BYTES,
  STORAGE_LIMIT_LABEL,
  WEEKLY_PUSHES,
} from '../shared/limits';
import type { entryLength } from '../shared/entry-length';
import { isEntryTooLong } from '../shared/entry-length';
import { isNotesTooLong } from '../shared/notes-length';
import { accountHash } from './account-hash';
import {
  insertPushWithinWeek,
  insertUsage,
  removePushFromWeek,
  savePushCount,
  storedBytes,
  takeBurstSlot,
} from './queries';

export async function takeCall(userId: string) {
  if (!(await takeBurstSlot(userId, BURST_CALLS, BURST_REFILL_SECONDS))) {
    throw new Refusal(
      'burst_limit',
      'Too many calls. Try again in a few seconds.',
      429
    );
  }
}

export function requireShortNotes(notes: string) {
  if (isNotesTooLong(notes)) {
    throw new Refusal(
      'notes_too_long',
      `Notes are over ${MAX_NOTES_LENGTH} characters. Nothing was saved. Split them into smaller pushes.`,
      400
    );
  }
}

// Checked when an entry is written, never when it is read, so that stored ones stay readable.
export function requireShortEntry(entry: Parameters<typeof entryLength>[0]) {
  if (isEntryTooLong(entry)) {
    throw new Refusal(
      'entry_too_long',
      `Entry is over ${MAX_ENTRY_LENGTH} characters.`,
      400
    );
  }
}

// The same limit for what a model wrote, which the caller did not see.
export function requireShortDraft(entry: Parameters<typeof entryLength>[0]) {
  if (isEntryTooLong(entry)) {
    throw new Refusal(
      'model_entry_too_long',
      `The model wrote an entry over ${MAX_ENTRY_LENGTH} characters. Nothing was saved. Split the notes into smaller pushes.`,
      400
    );
  }
}

// Taken before the push does any work, so that a full week costs nothing.
export async function takeWeeklyPush(userId: string) {
  const hash = await accountHash(userId);
  const usageId = await insertPushWithinWeek(userId, hash, WEEKLY_PUSHES);
  if (!usageId) {
    throw new Refusal(
      'weekly_limit',
      `Weekly limit of ${WEEKLY_PUSHES} pushes reached. It resets on Monday at 00:00 UTC.`,
      429
    );
  }

  return usageId;
}

export async function returnWeeklyPush(userId: string) {
  await removePushFromWeek(await accountHash(userId));
}

export function storageFull() {
  return new Refusal(
    'storage_full',
    `Storage limit of ${STORAGE_LIMIT_LABEL} reached. Nothing was saved. To free space, delete entries on the Entries page of the web app.`,
    413
  );
}

// An early answer for a full account; `hasStorageRoom` is what holds the limit.
export async function requireStorageLeft(userId: string) {
  if ((await storedBytes(userId)) >= MAX_STORAGE_BYTES) throw storageFull();
}

// Exact only in a transaction that holds the user's row.
export async function hasStorageRoom(
  tx: Transaction,
  userId: string,
  addedBytes: number
) {
  // What takes no more room is always taken, so that a full account can still trim.
  if (addedBytes <= 0) return true;

  return (await storedBytes(userId, tx)) + addedBytes <= MAX_STORAGE_BYTES;
}

// For a restore, which replaces everything stored.
export function requireStorageFits(bytes: number) {
  if (bytes > MAX_STORAGE_BYTES) {
    throw new Refusal(
      'storage_full',
      `These entries are over the storage limit of ${STORAGE_LIMIT_LABEL}. Nothing changed.`,
      413
    );
  }
}

// For test accounts, to reach the weekly limit without hundreds of calls.
export async function seedPushes(userId: string, count: number, at: Date) {
  if (count === 0) return;

  await insertUsage(userId, 'push', { count, createdAt: at });
  await savePushCount(await accountHash(userId), count, at);
}
