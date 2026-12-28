import { describe, expect, it } from 'vitest';
import { readEncryptionKey } from './encryption-key';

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
