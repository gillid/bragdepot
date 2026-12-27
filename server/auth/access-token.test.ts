import { describe, expect, it } from 'vitest';
import {
  createAccessToken,
  hashAccessToken,
  readBearerToken,
} from './access-token';

const token = `bd_${'a'.repeat(43)}`;

describe('createAccessToken', () => {
  it('makes a prefixed 256-bit token that the header reader accepts', () => {
    const created = createAccessToken();

    expect(created).toMatch(/^bd_[A-Za-z0-9_-]{43}$/);
    expect(readBearerToken(`Bearer ${created}`)).toBe(created);
    expect(createAccessToken()).not.toBe(created);
  });
});

describe('hashAccessToken', () => {
  it('is the SHA-256 of the token', () => {
    // The published test vector for "abc".
    expect(hashAccessToken('abc').toString('hex')).toBe(
      'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad'
    );
  });
});

describe('readBearerToken', () => {
  it('accepts the scheme in any case', () => {
    expect(readBearerToken(`bearer ${token}`)).toBe(token);
  });

  it.each([
    undefined,
    '',
    token,
    `Basic ${token}`,
    'Bearer ',
    'Bearer bd_short',
    `Bearer ${token}a`,
    `Bearer ${token} extra`,
  ])('rejects %s', (header) => {
    expect(readBearerToken(header)).toBeUndefined();
  });
});
