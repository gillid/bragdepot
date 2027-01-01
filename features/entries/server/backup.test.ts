import type { H3Event } from 'h3';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { openEncryptionKey } from '#features/encryption-keys/server/encryption-key';
import {
  requireShortEntry,
  requireStorageFits,
} from '#features/limits/server/limits';
import { insertUsage } from '#features/limits/server/queries';
import { track } from '#libs/analytics/server/track';
import { Refusal } from '#libs/http/server/refusal';
import { exportBackup } from './export-backup';
import { readEntries, replaceEntries } from './queries';
import { restoreBackup } from './restore-backup';

vi.mock('#features/encryption-keys/server/encryption-key', () => ({
  openEncryptionKey: vi.fn(),
}));
vi.mock('#features/limits/server/limits', () => ({
  takeCall: vi.fn(),
  requireStorageFits: vi.fn(),
  requireShortEntry: vi.fn(),
}));
vi.mock('#features/limits/server/queries', () => ({ insertUsage: vi.fn() }));
vi.mock('#libs/analytics/server/track', () => ({ track: vi.fn() }));
vi.mock('./queries', () => ({ readEntries: vi.fn(), replaceEntries: vi.fn() }));

const userId = '0b6f6a3e-9f0e-4a55-8d55-3f6f0a1c2b11';
const createdAt = '2026-03-01T10:00:00.000Z';
const entry = { action: 'Fixed a timeout', createdAt };
const backup = {
  format: 'bragdepot-backup' as const,
  version: 1 as const,
  exportedAt: createdAt,
  entries: [entry],
};
// The collaborators that read the event are mocked.
const event = {} as H3Event;

const restore = (shownUserId = userId) =>
  restoreBackup(event, userId, 'key', { userId: shownUserId, backup });

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(openEncryptionKey).mockResolvedValue(Buffer.alloc(32, 7));
  vi.mocked(replaceEntries).mockResolvedValue(true);
});

describe('backup', () => {
  it('stores a restored entry encrypted, and exports it back', async () => {
    await restore();
    const [, , stored = []] = vi.mocked(replaceEntries).mock.lastCall ?? [];
    vi.mocked(readEntries).mockResolvedValue(
      stored.map((row) => ({ ...row, updatedAt: row.createdAt }))
    );

    expect(stored[0]?.payload.includes('Fixed a timeout')).toBe(false);
    expect((await exportBackup(event, userId, 'key', 'web')).entries).toEqual([
      entry,
    ]);
  });

  it('keeps when a restored entry was edited', async () => {
    await restoreBackup(event, userId, 'key', {
      userId,
      backup: {
        ...backup,
        entries: [{ ...entry, editedAt: '2026-04-01T10:00:00.000Z' }],
      },
    });
    const [, , stored = []] = vi.mocked(replaceEntries).mock.lastCall ?? [];

    expect(stored[0]?.editedAt).toEqual(new Date('2026-04-01T10:00:00.000Z'));
  });

  it('records and counts a restore', async () => {
    await restore();

    expect(insertUsage).toHaveBeenCalledExactlyOnceWith(userId, 'restore');
    expect(track).toHaveBeenCalledExactlyOnceWith(
      event,
      'backup_restored',
      { entries: 1 },
      userId
    );
  });

  it('records and counts an export, with how it was asked for', async () => {
    vi.mocked(readEntries).mockResolvedValue([]);

    await exportBackup(event, userId, 'key', 'agent');

    expect(insertUsage).toHaveBeenCalledExactlyOnceWith(userId, 'export');
    expect(track).toHaveBeenCalledExactlyOnceWith(
      event,
      'backup_exported',
      { via: 'agent', entries: 0 },
      userId
    );
  });

  it('reports why an export was refused', async () => {
    vi.mocked(openEncryptionKey).mockRejectedValue(
      new Refusal('wrong_key', 'Wrong key.', 403)
    );

    await expect(exportBackup(event, userId, 'key', 'web')).rejects.toThrow();
    expect(insertUsage).not.toHaveBeenCalled();
    expect(track).toHaveBeenCalledExactlyOnceWith(
      event,
      'backup_refused',
      { action: 'export', reason: 'wrong_key' },
      userId
    );
  });

  it('changes nothing for a page of another account', async () => {
    await expect(
      restore('1c7f6a3e-9f0e-4a55-8d55-3f6f0a1c2b22')
    ).rejects.toMatchObject({ code: 'account_changed' });
    expect(replaceEntries).not.toHaveBeenCalled();
  });

  it('changes nothing when an entry is too long', async () => {
    vi.mocked(requireShortEntry).mockImplementation(() => {
      throw new Error('long');
    });

    await expect(restore()).rejects.toThrow('long');
    expect(replaceEntries).not.toHaveBeenCalled();
  });

  it('changes nothing when the entries do not fit', async () => {
    vi.mocked(requireStorageFits).mockImplementation(() => {
      throw new Error('full');
    });

    await expect(restore()).rejects.toThrow('full');
    expect(replaceEntries).not.toHaveBeenCalled();
  });

  it('says so when the key was replaced during the restore', async () => {
    vi.mocked(replaceEntries).mockResolvedValue(false);

    await expect(restore()).rejects.toMatchObject({ code: 'wrong_key' });
    expect(insertUsage).not.toHaveBeenCalled();
    expect(track).toHaveBeenCalledExactlyOnceWith(
      event,
      'backup_refused',
      { action: 'restore', reason: 'wrong_key' },
      userId
    );
  });
});
