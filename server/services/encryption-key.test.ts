import type { H3Event } from 'h3';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { track } from '#libs/analytics/server/track';
import {
  readEncryptionKeyHash,
  saveFirstEncryptionKeyHash,
} from '../db/encryption-keys';
import { ensureAccount } from '#features/accounts/server/account';
import {
  describeEncryptionKey,
  openEncryptionKey,
  registerEncryptionKey,
} from './encryption-key';

vi.mock('#features/accounts/server/account', () => ({
  ensureAccount: vi.fn(),
}));
vi.mock('#libs/analytics/server/track', () => ({ track: vi.fn() }));
vi.mock('../db/encryption-keys', () => ({
  saveFirstEncryptionKeyHash: vi.fn(),
  readEncryptionKeyHash: vi.fn(),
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

describe('describeEncryptionKey', () => {
  const otherKey = 'bdk_CAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAg';

  it.each([
    [key, true],
    [otherKey, false],
    [undefined, false],
  ])('says whether %s is the key in use', async (sent, isCurrent) => {
    vi.mocked(readEncryptionKeyHash).mockResolvedValue(keyHash);

    expect(await describeEncryptionKey(userId, sent)).toEqual({
      exists: true,
      isCurrent,
    });
  });

  it('has nothing in use before a key is set up', async () => {
    expect(await describeEncryptionKey(userId, key)).toEqual({
      exists: false,
      isCurrent: false,
    });
  });
});

describe('openEncryptionKey', () => {
  const otherKey = 'bdk_CAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAg';

  it('gives the key behind the registered hash', async () => {
    vi.mocked(readEncryptionKeyHash).mockResolvedValue(keyHash);

    expect(await openEncryptionKey(userId, key)).toEqual(Buffer.alloc(32, 7));
    expect(readEncryptionKeyHash).toHaveBeenCalledWith(userId);
  });

  it('says so when no key was ever set up, whatever was sent', async () => {
    await expect(openEncryptionKey(userId, undefined)).rejects.toMatchObject({
      reason: 'no_key_set',
    });
  });

  it.each([
    [undefined, 'missing_key'],
    ['bdk_short', 'malformed_key'],
    [otherKey, 'wrong_key'],
  ])('refuses %s', async (sent, reason) => {
    vi.mocked(readEncryptionKeyHash).mockResolvedValue(keyHash);

    await expect(openEncryptionKey(userId, sent)).rejects.toMatchObject({
      reason,
    });
  });
});
