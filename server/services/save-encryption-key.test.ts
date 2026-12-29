import type { H3Event } from 'h3';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { track } from '#libs/analytics/server/track';
import {
  decryptPayload,
  encryptPayload,
} from '#libs/encryption/server/payload';
import { discardEntries, reencryptEntries } from '../db/encryption-keys';
import { registerEncryptionKey } from '#features/encryption-keys/server/encryption-key';
import { saveEncryptionKey } from './save-encryption-key';

vi.mock('#libs/analytics/server/track', () => ({ track: vi.fn() }));
vi.mock('#features/encryption-keys/server/encryption-key', () => ({
  registerEncryptionKey: vi.fn(),
}));
vi.mock('../db/encryption-keys', () => ({
  discardEntries: vi.fn(),
  reencryptEntries: vi.fn(),
}));

const userId = '0b6f6a3e-9f0e-4a55-8d55-3f6f0a1c2b11';
const currentKey = 'bdk_BwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwc';
const key = 'bdk_CAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAg';
// The collaborators that read the event are mocked.
const event = {} as H3Event;

const save = (change: object) =>
  saveEncryptionKey(event, userId, { userId, key, ...change });

beforeEach(() => {
  vi.resetAllMocks();
});

describe('saveEncryptionKey', () => {
  it('registers a first key', async () => {
    await save({});

    expect(registerEncryptionKey).toHaveBeenCalledWith(event, userId, key);
  });

  it('re-encrypts each entry from the current key to the new one', async () => {
    vi.mocked(reencryptEntries).mockResolvedValue(true);
    const owner = { userId, entryId: 'entry' };
    const before = encryptPayload(Buffer.alloc(32, 7), owner, 'Kept');

    await save({ replaces: { currentKey } });
    const [, , reencrypt] = vi.mocked(reencryptEntries).mock.lastCall ?? [];
    const after = reencrypt?.({ id: 'entry', payload: before });

    expect(after && decryptPayload(Buffer.alloc(32, 8), owner, after)).toBe(
      'Kept'
    );
    expect(track).toHaveBeenCalledWith(
      event,
      'encryption_key_replaced',
      { entries: 'kept' },
      userId
    );
  });

  it('refuses a wrong current key', async () => {
    vi.mocked(reencryptEntries).mockResolvedValue(false);

    await expect(save({ replaces: { currentKey } })).rejects.toMatchObject({
      statusCode: 403,
    });
    await expect(
      save({ replaces: { currentKey: 'mistyped' } })
    ).rejects.toMatchObject({ statusCode: 403 });
    expect(track).toHaveBeenCalledTimes(2);
    expect(track).toHaveBeenCalledWith(
      event,
      'encryption_key_replacement_refused',
      {},
      userId
    );
  });

  it('discards the entries of a lost key', async () => {
    vi.mocked(discardEntries).mockResolvedValue(true);

    await save({ replaces: { discardEntries: true } });

    expect(discardEntries).toHaveBeenCalledWith(userId, expect.any(Buffer));
    expect(reencryptEntries).not.toHaveBeenCalled();
  });

  it('changes nothing for a page of another account or a bad key', async () => {
    await expect(
      save({ userId: 'someone else', replaces: { discardEntries: true } })
    ).rejects.toMatchObject({ statusCode: 409 });
    await expect(
      save({ key: 'bdk_short', replaces: { discardEntries: true } })
    ).rejects.toMatchObject({ statusCode: 400 });
    expect(discardEntries).not.toHaveBeenCalled();
  });
});
