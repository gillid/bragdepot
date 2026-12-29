import { createHash, randomBytes } from 'node:crypto';

// The prefix lets people and secret scanners recognize a leaked token.
const PREFIX = 'bd_';
const BEARER = /^Bearer +(bd_[A-Za-z0-9_-]{43})$/i;

export function createAccessToken() {
  return `${PREFIX}${randomBytes(32).toString('base64url')}`;
}

// Unsalted and fast is enough for 256 random bits, and lets the token be looked up by hash.
export function hashAccessToken(token: string) {
  return createHash('sha256').update(token).digest();
}

export function readBearerToken(authorization: string | undefined) {
  return authorization?.match(BEARER)?.[1];
}
