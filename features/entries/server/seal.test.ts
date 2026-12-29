import { describe, expect, it } from 'vitest';
import { openEntry, sealEntry } from './seal';

const key = Buffer.alloc(32, 7);
const owner = { userId: 'user', entryId: 'entry' };

describe('a sealed entry', () => {
  it('opens to its content, which it does not show', () => {
    const payload = sealEntry(key, owner, { action: 'Fixed a timeout' });

    expect(payload.includes('Fixed a timeout')).toBe(false);
    expect(openEntry(key, owner, payload)).toEqual({
      action: 'Fixed a timeout',
    });
  });

  it('does not open as another entry', () => {
    const payload = sealEntry(key, owner, { action: 'Fixed a timeout' });

    expect(() =>
      openEntry(key, { ...owner, entryId: 'other' }, payload)
    ).toThrow();
  });

  it('is not made of content that is not an entry', () => {
    expect(() => sealEntry(key, owner, { action: ' ' })).toThrow();
  });
});
