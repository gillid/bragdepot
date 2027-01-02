import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Transaction } from '#libs/db/server/transaction';
import { accountHash } from './account-hash';
import { insertPushWithinWeek, storedBytes, takeBurstSlot } from './queries';
import {
  hasStorageRoom,
  requireShortDraft,
  requireShortEntry,
  requireShortNotes,
  requireStorageFits,
  requireStorageLeft,
  takeCall,
  takeWeeklyPush,
} from './limits';

vi.mock('./queries', () => ({
  takeBurstSlot: vi.fn(),
  insertPushWithinWeek: vi.fn(),
  storedBytes: vi.fn(),
}));
vi.mock('./account-hash', () => ({ accountHash: vi.fn() }));

const userId = '0b6f6a3e-9f0e-4a55-8d55-3f6f0a1c2b11';
const hash = Buffer.alloc(32, 1);

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(accountHash).mockResolvedValue(hash);
});

describe('takeCall', () => {
  it('allows bursts of ten calls, one more every six seconds', async () => {
    vi.mocked(takeBurstSlot).mockResolvedValue(true);

    await takeCall(userId);

    expect(takeBurstSlot).toHaveBeenCalledWith(userId, 10, 6);
  });

  it('refuses a call with no slot free', async () => {
    vi.mocked(takeBurstSlot).mockResolvedValue(false);

    await expect(takeCall(userId)).rejects.toMatchObject({
      code: 'burst_limit',
      message: 'Too many calls. Try again in a few seconds.',
    });
  });
});

describe('requireShortEntry', () => {
  it('takes 1000 characters across the fields and no more', () => {
    const entry = { action: 'a'.repeat(600), result: 'b'.repeat(400) };

    expect(() => requireShortEntry(entry)).not.toThrow();
    expect(() => requireShortEntry({ ...entry, occurred: 'c' })).toThrow(
      'Entry is over 1000 characters.'
    );
  });

  it('counts an emoji as one character', () => {
    expect(() =>
      requireShortEntry({ action: '🚀'.repeat(1000) })
    ).not.toThrow();
  });
});

describe('requireShortNotes', () => {
  it('takes 1000 characters, counting an emoji as one, and no more', () => {
    expect(() => requireShortNotes('🚀'.repeat(1000))).not.toThrow();
    expect(() => requireShortNotes('a'.repeat(1001))).toThrow(
      'Notes are over 1000 characters. Nothing was saved. Split them into smaller pushes.'
    );
  });
});

describe('requireShortDraft', () => {
  it('says that the model wrote too much, and what to do', () => {
    expect(() => requireShortDraft({ action: 'a'.repeat(1001) })).toThrow(
      'The model wrote an entry over 1000 characters. Nothing was saved. Split the notes into smaller pushes.'
    );
    expect(() => requireShortDraft({ action: 'a'.repeat(1000) })).not.toThrow();
  });
});

describe('takeWeeklyPush', () => {
  it('takes one of 200 pushes a week, counted per account hash', async () => {
    vi.mocked(insertPushWithinWeek).mockResolvedValue('usage-id');

    await expect(takeWeeklyPush(userId)).resolves.toBe('usage-id');

    expect(insertPushWithinWeek).toHaveBeenCalledWith(userId, hash, 200);
  });

  it('refuses a push when the week is full', async () => {
    vi.mocked(insertPushWithinWeek).mockResolvedValue(undefined);

    await expect(takeWeeklyPush(userId)).rejects.toMatchObject({
      code: 'weekly_limit',
      message: expect.stringContaining('Weekly limit of 200 pushes reached.'),
    });
  });
});

describe('storage', () => {
  it('refuses a push once 3 MB are stored', async () => {
    vi.mocked(storedBytes).mockResolvedValue(2_999_999);
    await expect(requireStorageLeft(userId)).resolves.toBeUndefined();

    vi.mocked(storedBytes).mockResolvedValue(3_000_000);
    await expect(requireStorageLeft(userId)).rejects.toMatchObject({
      code: 'storage_full',
      message: expect.stringContaining('Storage limit of 3 MB reached.'),
    });
  });

  it('has room for a push up to 3 MB and no further', async () => {
    // The stored bytes are mocked, so the transaction is never used.
    const tx = {} as Transaction;
    vi.mocked(storedBytes).mockResolvedValue(2_999_000);

    expect(await hasStorageRoom(tx, userId, 1_000)).toBe(true);
    expect(await hasStorageRoom(tx, userId, 1_001)).toBe(false);
  });

  it('lets a full account shorten an entry', async () => {
    const tx = {} as Transaction;
    vi.mocked(storedBytes).mockResolvedValue(3_000_100);

    expect(await hasStorageRoom(tx, userId, -50)).toBe(true);
    expect(await hasStorageRoom(tx, userId, 0)).toBe(true);
    expect(await hasStorageRoom(tx, userId, 1)).toBe(false);
  });

  it('takes a restore of 3 MB and no more', () => {
    expect(() => requireStorageFits(3_000_000)).not.toThrow();
    expect(() => requireStorageFits(3_000_001)).toThrow(
      'over the storage limit of 3 MB'
    );
  });
});
