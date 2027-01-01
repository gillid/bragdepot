import { describe, expect, it, vi } from 'vitest';
import { readEntries } from './queries';
import { readOpenEntries } from './read-entries';
import { sealEntry } from './seal';

vi.mock('./queries', () => ({ readEntries: vi.fn() }));

const userId = '0b6f6a3e-9f0e-4a55-8d55-3f6f0a1c2b11';
const key = Buffer.alloc(32, 7);
const createdAt = new Date('2026-03-01T10:00:00.000Z');

const row = (id: string, action: string, updatedAt: Date) => ({
  id,
  payload: sealEntry(key, { userId, entryId: id }, { action }),
  createdAt,
  updatedAt,
});

describe('readOpenEntries', () => {
  it('tells when an entry was edited, and only for an edited one', async () => {
    vi.mocked(readEntries).mockResolvedValue([
      row('a', 'As pushed', createdAt),
      row('b', 'Told better', new Date('2026-04-01T10:00:00.000Z')),
    ]);

    expect(await readOpenEntries(userId, key)).toStrictEqual([
      { id: 'a', action: 'As pushed', createdAt: '2026-03-01T10:00:00.000Z' },
      {
        id: 'b',
        action: 'Told better',
        createdAt: '2026-03-01T10:00:00.000Z',
        editedAt: '2026-04-01T10:00:00.000Z',
      },
    ]);
  });
});
