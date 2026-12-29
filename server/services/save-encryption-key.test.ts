import type { H3Event } from 'h3';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { KeyReplacement } from '#features/encryption-keys/shared/replacement';
import { track } from '#libs/analytics/server/track';
import {
  decryptPayload,
  encryptPayload,
} from '#libs/encryption/server/payload';
import { discardEntries, reencryptEntries } from '../db/entries';
import { replaceKey } from './save-encryption-key';

vi.mock('#libs/analytics/server/track', () => ({ track: vi.fn() }));
vi.mock('../db/entries', () => ({
  discardEntries: vi.fn(),
  reencryptEntries: vi.fn(),
}));

const userId = '0b6f6a3e-9f0e-4a55-8d55-3f6f0a1c2b11';
const currentKey = 'bdk_BwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwc';
const key = 'bdk_CAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAg';
// The collaborators that read the event are mocked.
const event = {} as H3Event;

const replace = (replaces: KeyReplacement) =>
  replaceKey(event, userId, key, replaces);

beforeEach(() => {
  vi.resetAllMocks();
});

describe('replaceKey', () => {
  it('re-encrypts each entry from the current key to the new one', async () => {
    vi.mocked(reencryptEntries).mockResolvedValue(true);
    const owner = { userId, entryId: 'entry' };
    const before = encryptPayload(Buffer.alloc(32, 7), owner, 'Kept');

    await replace({ currentKey });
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

    await expect(replace({ currentKey })).rejects.toMatchObject({
      statusCode: 403,
    });
    await expect(replace({ currentKey: 'mistyped' })).rejects.toMatchObject({
      statusCode: 403,
    });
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

    await replace({ discardEntries: true });

    expect(discardEntries).toHaveBeenCalledWith(userId, expect.any(Buffer));
    expect(reencryptEntries).not.toHaveBeenCalled();
  });

  it('changes nothing for a new key that is not one', async () => {
    await expect(
      replaceKey(event, userId, 'bdk_short', { discardEntries: true })
    ).rejects.toMatchObject({ statusCode: 400 });
    expect(discardEntries).not.toHaveBeenCalled();
  });
});
