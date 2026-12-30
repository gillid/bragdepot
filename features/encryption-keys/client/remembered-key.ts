// A key the user typed and the server accepted, so that it is typed once per tab.
// A generated key is never put here: using it stays a conscious act.
const PREFIX = 'bragdepot:key:';

export function readRememberedKey(userId: string) {
  try {
    return sessionStorage.getItem(PREFIX + userId) ?? undefined;
  } catch {
    return undefined;
  }
}

export function rememberKey(userId: string, key: string) {
  try {
    sessionStorage.setItem(PREFIX + userId, key);
  } catch {
    // Blocked or full storage only means typing the key again.
  }
}

// Only the key that was refused: another may have been remembered since.
export function forgetKey(userId: string, key: string) {
  try {
    if (readRememberedKey(userId) === key) {
      sessionStorage.removeItem(PREFIX + userId);
    }
  } catch {
    // Blocked storage holds nothing to remove.
  }
}

// After a replacement, unless the new key has been typed in since.
export function forgetReplacedKey(userId: string, newKey: string) {
  const remembered = readRememberedKey(userId);
  if (remembered && remembered !== newKey) forgetKey(userId, remembered);
}

export function forgetKeysOfOthers(userId: string | undefined) {
  try {
    for (const name of Object.keys(sessionStorage)) {
      if (name.startsWith(PREFIX) && name !== `${PREFIX}${userId}`) {
        sessionStorage.removeItem(name);
      }
    }
  } catch {
    // Blocked storage holds nothing to remove.
  }
}
