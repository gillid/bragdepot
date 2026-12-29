import type { H3Event } from 'h3';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { registerEncryptionKey } from '#features/encryption-keys/server/encryption-key';
import { replaceKey } from './replace-key';
import { saveEncryptionKey } from './save-encryption-key';

vi.mock('#features/encryption-keys/server/encryption-key', () => ({
  registerEncryptionKey: vi.fn(),
}));
vi.mock('./replace-key', () => ({ replaceKey: vi.fn() }));

const userId = '0b6f6a3e-9f0e-4a55-8d55-3f6f0a1c2b11';
const key = 'bdk_CAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAg';
// The collaborators that read the event are mocked.
const event = {} as H3Event;

beforeEach(() => {
  vi.resetAllMocks();
});

describe('saveEncryptionKey', () => {
  it('registers a first key', async () => {
    await saveEncryptionKey(event, userId, { userId, key });

    expect(registerEncryptionKey).toHaveBeenCalledWith(event, userId, key);
    expect(replaceKey).not.toHaveBeenCalled();
  });

  it('replaces a key that is already set', async () => {
    const replaces = { discardEntries: true } as const;

    await saveEncryptionKey(event, userId, { userId, key, replaces });

    expect(replaceKey).toHaveBeenCalledWith(event, userId, key, replaces);
    expect(registerEncryptionKey).not.toHaveBeenCalled();
  });

  it('changes nothing for a page of another account', async () => {
    await expect(
      saveEncryptionKey(event, userId, {
        userId: '7d9d1b52-57a4-4a43-9a53-0e4f4a0c9b77',
        key,
        replaces: { discardEntries: true },
      })
    ).rejects.toMatchObject({ statusCode: 409 });
    expect(replaceKey).not.toHaveBeenCalled();
    expect(registerEncryptionKey).not.toHaveBeenCalled();
  });
});
