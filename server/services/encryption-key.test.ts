import type { H3Event } from 'h3';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { track } from '../analytics/track';
import { saveFirstEncryptionKeyHash } from '../db/encryption-keys';
import { ensureAccount } from './accounts';
import { registerEncryptionKey } from './encryption-key';

vi.mock('./accounts', () => ({ ensureAccount: vi.fn() }));
vi.mock('../analytics/track', () => ({ track: vi.fn() }));
vi.mock('../db/encryption-keys', () => ({
  saveFirstEncryptionKeyHash: vi.fn(),
}));

const userId = '0b6f6a3e-9f0e-4a55-8d55-3f6f0a1c2b11';
const key = 'bdk_BwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwc';
// SHA-256 of the 32 bytes behind `key`, worked out ahead of time.
const keyHash = Buffer.from(
  '4bb06f8e4e3a7715d201d573d0aa423762e55dabd61a2c02278fa56cc6d294e0',
  'hex'
);
// The collaborators that read the event are mocked.
const event = {} as H3Event;

afterEach(() => {
  vi.resetAllMocks();
});

describe('registerEncryptionKey', () => {
  it('stores only the hash, in an account row that exists', async () => {
    vi.mocked(saveFirstEncryptionKeyHash).mockResolvedValue(true);

    await registerEncryptionKey(event, userId, key);

    expect(saveFirstEncryptionKeyHash).toHaveBeenCalledWith(userId, keyHash);
    expect(ensureAccount).toHaveBeenCalledBefore(
      vi.mocked(saveFirstEncryptionKeyHash)
    );
    expect(track).toHaveBeenCalledWith(
      event,
      'encryption_key_registered',
      {},
      userId
    );
  });

  it('does not replace a key that is already set', async () => {
    vi.mocked(saveFirstEncryptionKeyHash).mockResolvedValue(false);

    await expect(
      registerEncryptionKey(event, userId, key)
    ).rejects.toMatchObject({ statusCode: 409 });
    expect(track).not.toHaveBeenCalled();
  });

  it('saves nothing for a malformed key', async () => {
    await expect(
      registerEncryptionKey(event, userId, 'bdk_short')
    ).rejects.toMatchObject({ statusCode: 400 });
    expect(saveFirstEncryptionKeyHash).not.toHaveBeenCalled();
  });
});
