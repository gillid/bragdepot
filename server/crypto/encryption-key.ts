import { createHash, randomBytes } from 'node:crypto';

// The prefix lets people and secret scanners recognize a leaked key.
const FORMAT = /^bdk_([A-Za-z0-9_-]{43})$/;

export function readEncryptionKey(text: string | undefined) {
  const encoded = text?.match(FORMAT)?.[1];

  return encoded ? Buffer.from(encoded, 'base64url') : undefined;
}

// Unsalted and fast is enough for 256 random bits.
export function hashEncryptionKey(key: Buffer) {
  return createHash('sha256').update(key).digest();
}

export function createEncryptionKey() {
  return `bdk_${randomBytes(32).toString('base64url')}`;
}
