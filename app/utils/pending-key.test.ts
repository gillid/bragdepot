import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  readPendingKey,
  removePendingKey,
  writePendingKey,
} from './pending-key';

function useStorage() {
  const items = new Map<string, string>();
  vi.stubGlobal('sessionStorage', {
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

    writePendingKey('first', 'bdk_first');

    expect(readPendingKey('first')).toBe('bdk_first');
    expect(readPendingKey('second')).toBeUndefined();
    removePendingKey('first');
    expect(readPendingKey('first')).toBeUndefined();
  });

  it('says when the browser keeps nothing', () => {
    vi.stubGlobal('sessionStorage', {
      setItem: () => {
        throw new Error('QuotaExceededError');
      },
    });

    expect(writePendingKey('user', 'bdk_new')).toBe(false);
  });
});
