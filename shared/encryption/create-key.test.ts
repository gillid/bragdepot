import { describe, expect, it } from 'vitest';
import { createEncryptionKey } from './create-key';

describe('createEncryptionKey', () => {
  it('makes a new key each time, in the accepted format', () => {
    const [first, second] = [createEncryptionKey(), createEncryptionKey()];

    expect(first).toMatch(/^bdk_[A-Za-z0-9_-]{43}$/);
    expect(second).not.toBe(first);
  });
});
