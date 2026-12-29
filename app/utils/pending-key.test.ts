import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  readPendingKey,
  removePendingKey,
  writePendingKey,
} from './pending-key';

function useStorage() {
  const items = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (name: string) => items.get(name) ?? null,
    setItem: (name: string, value: string) => items.set(name, value),
    removeItem: (name: string) => items.delete(name),
  });

  return items;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('pending key', () => {
  it('keeps one key for each account until removed', () => {
    useStorage();

    writePendingKey('first', { key: 'bdk_first', isConfirmed: false });

    expect(readPendingKey('first')).toEqual({
      key: 'bdk_first',
      isConfirmed: false,
    });
    expect(readPendingKey('second')).toBeUndefined();
    removePendingKey('first');
    expect(readPendingKey('first')).toBeUndefined();
  });

  it('ignores what it did not write', () => {
    const items = useStorage();

    items.set('bragdepot:new-key:user', 'not JSON');
    expect(readPendingKey('user')).toBeUndefined();
    items.set('bragdepot:new-key:user', '{"key":1}');
    expect(readPendingKey('user')).toBeUndefined();
  });

  it('says when the browser keeps nothing', () => {
    vi.stubGlobal('localStorage', {
      setItem: () => {
        throw new Error('QuotaExceededError');
      },
    });

    expect(
      writePendingKey('user', { key: 'bdk_new', isConfirmed: false })
    ).toBe(false);
  });
});
