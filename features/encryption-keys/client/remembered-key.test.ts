import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  forgetKey,
  forgetKeysOfOthers,
  forgetReplacedKey,
  readRememberedKey,
  rememberKey,
} from './remembered-key';

// Items are own properties, as in a browser, so that Object.keys lists them.
function useStorage() {
  const items: Record<string, string> = {};
  const methods = {
    getItem: (name: string) => items[name] ?? null,
    setItem: (name: string, value: string) => {
      items[name] = value;
    },
    removeItem: (name: string) => {
      Reflect.deleteProperty(items, name);
    },
  };
  for (const [name, value] of Object.entries(methods)) {
    Object.defineProperty(items, name, { value });
  }
  vi.stubGlobal('sessionStorage', items);
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('remembered key', () => {
  it('is kept for each account', () => {
    useStorage();

    rememberKey('first', 'bdk_first');

    expect(readRememberedKey('first')).toBe('bdk_first');
    expect(readRememberedKey('second')).toBeUndefined();
  });

  it('is forgotten only if it is the refused one', () => {
    useStorage();
    rememberKey('user', 'bdk_good');

    forgetKey('user', 'bdk_typo');
    expect(readRememberedKey('user')).toBe('bdk_good');

    forgetKey('user', 'bdk_good');
    expect(readRememberedKey('user')).toBeUndefined();
  });

  it('drops the old key after a replacement, but not the new one', () => {
    useStorage();
    rememberKey('user', 'bdk_old');

    forgetReplacedKey('user', 'bdk_new');
    expect(readRememberedKey('user')).toBeUndefined();

    rememberKey('user', 'bdk_new');
    forgetReplacedKey('user', 'bdk_new');
    expect(readRememberedKey('user')).toBe('bdk_new');
  });

  it('keeps only the signed-in account', () => {
    useStorage();
    rememberKey('first', 'bdk_first');
    rememberKey('second', 'bdk_second');

    forgetKeysOfOthers('second');
    expect(readRememberedKey('first')).toBeUndefined();
    expect(readRememberedKey('second')).toBe('bdk_second');

    forgetKeysOfOthers(undefined);
    expect(readRememberedKey('second')).toBeUndefined();
  });

  it('does without a browser that keeps nothing', () => {
    vi.stubGlobal('sessionStorage', undefined);

    rememberKey('user', 'bdk_key');

    expect(readRememberedKey('user')).toBeUndefined();
  });
});
