import { beforeEach, describe, expect, it, vi } from 'vitest';
import { insertEntriesWithinWeek, readEntries } from '../db/entries';
import { openEncryptionKey } from './encryption-key';
import { pullEntries, pushNotes } from './entries';
import { takeCall } from './limits';

vi.mock('./encryption-key', () => ({ openEncryptionKey: vi.fn() }));
vi.mock('./limits', async (importActual) => ({
  ...(await importActual()),
  takeCall: vi.fn(),
}));
vi.mock('../db/entries', () => ({
  insertEntriesWithinWeek: vi.fn(),
  readEntries: vi.fn(),
}));

const userId = '0b6f6a3e-9f0e-4a55-8d55-3f6f0a1c2b11';
const createdAt = new Date('2026-03-01T10:00:00.000Z');

async function push(notes: string) {
  await pushNotes(userId, 'key', notes);
  const [, added] = vi.mocked(insertEntriesWithinWeek).mock.lastCall ?? [];

  return added ?? [];
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(openEncryptionKey).mockResolvedValue(Buffer.alloc(32, 7));
  vi.mocked(insertEntriesWithinWeek).mockResolvedValue(true);
});

describe('entries', () => {
  it('stores notes encrypted, and pulls them back', async () => {
    const stored = await push('Fixed a timeout');
    vi.mocked(readEntries).mockResolvedValue(
      stored.map((entry) => ({ ...entry, createdAt }))
    );

    expect(stored[0]?.payload.includes('Fixed a timeout')).toBe(false);
    expect(await pullEntries(userId, 'key')).toEqual([
      {
        id: stored[0]?.id,
        action: 'Fixed a timeout',
        createdAt: '2026-03-01T10:00:00.000Z',
      },
    ]);
  });

  it('touches nothing when the key is refused', async () => {
    vi.mocked(openEncryptionKey).mockRejectedValue(new Error('refused'));

    await expect(pushNotes(userId, 'key', 'No')).rejects.toThrow('refused');
    await expect(pullEntries(userId, 'key')).rejects.toThrow('refused');
    expect(insertEntriesWithinWeek).not.toHaveBeenCalled();
    expect(readEntries).not.toHaveBeenCalled();
  });

  it('says so when the week is full', async () => {
    vi.mocked(insertEntriesWithinWeek).mockResolvedValue(false);

    await expect(pushNotes(userId, 'key', 'No')).rejects.toThrow(
      'Weekly limit of 200 pushes reached.'
    );
    expect(insertEntriesWithinWeek).toHaveBeenCalledWith(
      userId,
      expect.any(Array),
      200
    );
  });

  it('touches nothing in a burst', async () => {
    vi.mocked(takeCall).mockRejectedValue(new Error('burst'));

    await expect(pushNotes(userId, 'key', 'No')).rejects.toThrow('burst');
    await expect(pullEntries(userId, 'key')).rejects.toThrow('burst');
    expect(insertEntriesWithinWeek).not.toHaveBeenCalled();
    expect(readEntries).not.toHaveBeenCalled();
  });
});
