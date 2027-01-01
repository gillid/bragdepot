import type { H3Event } from 'h3';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { openEncryptionKey } from '#features/encryption-keys/server/encryption-key';
import { requireShortEntry } from '#features/limits/server/limits';
import { Refusal } from '#libs/http/server/refusal';
import { track } from '#libs/analytics/server/track';
import { deleteEntry } from './delete-entry';
import { removeEntry, replaceEntry } from './queries';
import { openEntry } from './seal';
import { updateEntry } from './update-entry';

vi.mock('#features/encryption-keys/server/encryption-key', () => ({
  openEncryptionKey: vi.fn(),
}));
vi.mock('#features/limits/server/limits', () => ({
  takeCall: vi.fn(),
  requireShortEntry: vi.fn(),
  storageFull: () => new Refusal('storage_full', 'Full.', 413),
}));
vi.mock('#libs/analytics/server/track', () => ({ track: vi.fn() }));
vi.mock('./queries', () => ({ replaceEntry: vi.fn(), removeEntry: vi.fn() }));

const userId = '0b6f6a3e-9f0e-4a55-8d55-3f6f0a1c2b11';
const otherUserId = '1c7f6a3e-9f0e-4a55-8d55-3f6f0a1c2b22';
const entryId = '2d8f6a3e-9f0e-4a55-8d55-3f6f0a1c2b33';
const key = Buffer.alloc(32, 7);
const content = { action: 'Fixed a timeout', result: 'p95 down 90%' };
// The collaborators that read the event are mocked.
const event = {} as H3Event;

const update = (shownUserId = userId) =>
  updateEntry(event, userId, 'key', {
    userId: shownUserId,
    entryId,
    content,
  });
const remove = (shownUserId = userId) =>
  deleteEntry(event, userId, 'key', { userId: shownUserId, entryId });

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(openEncryptionKey).mockResolvedValue(key);
  vi.mocked(replaceEntry).mockResolvedValue('saved');
});

describe('changing an entry', () => {
  it('stores the edit encrypted under the same id', async () => {
    await update();
    const [, , saved] = vi.mocked(replaceEntry).mock.lastCall ?? [];

    expect(saved?.id).toBe(entryId);
    expect(saved?.payload.includes('Fixed a timeout')).toBe(false);
    expect(
      openEntry(key, { userId, entryId }, saved?.payload ?? Buffer.of())
    ).toEqual(content);
  });

  it('counts an edit', async () => {
    await update();

    expect(track).toHaveBeenCalledExactlyOnceWith(
      event,
      'entry_updated',
      {},
      userId
    );
  });

  it('reports why a deletion was refused', async () => {
    await expect(remove(otherUserId)).rejects.toThrow();

    expect(track).toHaveBeenCalledExactlyOnceWith(
      event,
      'entry_refused',
      { action: 'delete', reason: 'account_changed' },
      userId
    );
  });

  it('changes nothing for a page of another account', async () => {
    const refused = { code: 'account_changed' };

    await expect(update(otherUserId)).rejects.toMatchObject(refused);
    await expect(remove(otherUserId)).rejects.toMatchObject(refused);
    expect(replaceEntry).not.toHaveBeenCalled();
    expect(removeEntry).not.toHaveBeenCalled();
  });

  it('changes nothing when the key is refused', async () => {
    vi.mocked(openEncryptionKey).mockRejectedValue(new Error('refused'));

    await expect(update()).rejects.toThrow('refused');
    await expect(remove()).rejects.toThrow('refused');
    expect(replaceEntry).not.toHaveBeenCalled();
    expect(removeEntry).not.toHaveBeenCalled();
  });

  it('changes nothing when the entry is too long', async () => {
    vi.mocked(requireShortEntry).mockImplementation(() => {
      throw new Error('long');
    });

    await expect(update()).rejects.toThrow('long');
    expect(replaceEntry).not.toHaveBeenCalled();
  });

  it.each([
    ['wrong_key', 'wrong_key'],
    ['not_found', 'entry_not_found'],
    ['storage_full', 'storage_full'],
  ] as const)('refuses when the save finds %s', async (found, code) => {
    vi.mocked(replaceEntry).mockResolvedValue(found);

    await expect(update()).rejects.toMatchObject({ code });
    expect(track).toHaveBeenCalledExactlyOnceWith(
      event,
      'entry_refused',
      { action: 'update', reason: code },
      userId
    );
  });

  it('counts a deletion only when something was deleted', async () => {
    vi.mocked(removeEntry).mockResolvedValueOnce(true);

    await remove();
    await remove();

    expect(track).toHaveBeenCalledExactlyOnceWith(
      event,
      'entry_deleted',
      {},
      userId
    );
  });
});
