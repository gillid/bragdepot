import { describe, expect, it } from 'vitest';
import { decryptPayload, encryptPayload } from './payload';

const key = Buffer.alloc(32, 7);
const owner = {
  userId: '0b6f6a3e-9f0e-4a55-8d55-3f6f0a1c2b11',
  entryId: '7d9d1b52-57a4-4a43-9a53-0e4f4a0c9b77',
};
// "Fixed a timeout" under this key and owner, with a nonce of 9s, made with node:crypto alone.
const stored = Buffer.from(
  '0109090909090909090909090961ecfcf1dad0a041d40ba65d899fd710f665715eeb5d80551b2b1e4b8e3e02',
  'hex'
);

function tampered(index: number) {
  const copy = Buffer.from(stored);
  copy.writeUInt8(copy.readUInt8(index) ^ 1, index);

  return copy;
}

describe('payload encryption', () => {
  // Entries already in the database must stay readable.
  it('reads the stored format', () => {
    expect(decryptPayload(key, owner, stored)).toBe('Fixed a timeout');
  });

  it('reads what it wrote', () => {
    const payload = encryptPayload(key, owner, 'Łódź ✓');

    expect(decryptPayload(key, owner, payload)).toBe('Łódź ✓');
  });

  it('does not care about the case of an id', () => {
    const shouted = {
      userId: owner.userId.toUpperCase(),
      entryId: owner.entryId.toUpperCase(),
    };

    expect(decryptPayload(key, shouted, stored)).toBe('Fixed a timeout');
  });

  it('never writes the same bytes twice', () => {
    expect(encryptPayload(key, owner, 'same')).not.toEqual(
      encryptPayload(key, owner, 'same')
    );
  });

  it('refuses another key', () => {
    expect(() => decryptPayload(Buffer.alloc(32, 8), owner, stored)).toThrow();
  });

  it.each([
    { ...owner, userId: owner.entryId },
    { ...owner, entryId: owner.userId },
  ])('refuses a payload moved elsewhere', (elsewhere) => {
    expect(() => decryptPayload(key, elsewhere, stored)).toThrow();
  });

  it.each([0, 1, 13, stored.length - 1])(
    'refuses a change to byte %i',
    (index) => {
      expect(() => decryptPayload(key, owner, tampered(index))).toThrow();
    }
  );

  it('refuses a truncated payload', () => {
    expect(() => decryptPayload(key, owner, stored.subarray(0, -4))).toThrow();
  });
});
