import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';

// Stored as: version, nonce, ciphertext, tag.
const VERSION = 1;
const CIPHER = 'aes-256-gcm';
const NONCE_BYTES = 12;
const TAG_BYTES = 16;

export interface PayloadOwner {
  userId: string;
  entryId: string;
}

// Authenticated but not stored, so a payload moved to another row or user does not decrypt.
function associatedData({ userId, entryId }: PayloadOwner) {
  // Lowercased, as Postgres returns a uuid, whatever case the caller's was in.
  return Buffer.from(`${VERSION}:${userId}:${entryId}`.toLowerCase());
}

export function encryptPayload(
  key: Buffer,
  owner: PayloadOwner,
  plaintext: string
) {
  const nonce = randomBytes(NONCE_BYTES);
  const cipher = createCipheriv(CIPHER, key, nonce);
  cipher.setAAD(associatedData(owner));
  const ciphertext = Buffer.concat([
    cipher.update(plaintext, 'utf8'),
    cipher.final(),
  ]);

  return Buffer.concat([
    Buffer.of(VERSION),
    nonce,
    ciphertext,
    cipher.getAuthTag(),
  ]);
}

export function decryptPayload(
  key: Buffer,
  owner: PayloadOwner,
  payload: Buffer
) {
  if (payload[0] !== VERSION) throw new Error('Unknown payload version');

  const nonce = payload.subarray(1, 1 + NONCE_BYTES);
  const ciphertext = payload.subarray(1 + NONCE_BYTES, -TAG_BYTES);
  // Without a fixed length, a truncated tag would be accepted.
  const decipher = createDecipheriv(CIPHER, key, nonce, {
    authTagLength: TAG_BYTES,
  });
  decipher.setAAD(associatedData(owner));
  decipher.setAuthTag(payload.subarray(-TAG_BYTES));

  return Buffer.concat([
    decipher.update(ciphertext),
    decipher.final(),
  ]).toString('utf8');
}
