import { describe, expect, it } from 'vitest';
import {
  createEncryptionKey,
  hashEncryptionKey,
  readEncryptionKey,
} from './encryption-key';

const encoded = 'BwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwc';

describe('readEncryptionKey', () => {
  it('reads the 32 bytes of a key', () => {
    expect(readEncryptionKey(`bdk_${encoded}`)).toEqual(Buffer.alloc(32, 7));
  });

  it.each([
    undefined,
    '',
    encoded,
    `bd_${encoded}`,
    `bdk_${encoded.slice(1)}`,
    `bdk_${encoded}A`,
    `bdk_${encoded.slice(1)}+`,
    ` bdk_${encoded}`,
  ])('refuses %j', (text) => {
    expect(readEncryptionKey(text)).toBeUndefined();
  });
});

describe('createEncryptionKey', () => {
  it('makes a new key of 32 bytes each time', () => {
    const [first, second] = [createEncryptionKey(), createEncryptionKey()];

    expect(readEncryptionKey(first)).toHaveLength(32);
    expect(second).not.toBe(first);
  });
});

describe('hashEncryptionKey', () => {
  // Registered hashes must keep matching. SHA-256 of 32 bytes of 7, worked out ahead of time.
  it('is the SHA-256 of the key', () => {
    expect(hashEncryptionKey(Buffer.alloc(32, 7)).toString('hex')).toBe(
      '4bb06f8e4e3a7715d201d573d0aa423762e55dabd61a2c02278fa56cc6d294e0'
    );
  });
});
