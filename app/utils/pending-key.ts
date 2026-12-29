// A new key waits here from before it is sent until the server confirms it, so
// that a lost answer or a reload does not take the only copy. Ends with the tab.
const storageKey = (userId: string) => `bragdepot:new-key:${userId}`;

export function readPendingKey(userId: string) {
  try {
    return sessionStorage.getItem(storageKey(userId)) ?? undefined;
  } catch {
    return undefined;
  }
}

// False when the browser keeps nothing, as with storage blocked or full.
export function writePendingKey(userId: string, key: string) {
  try {
    sessionStorage.setItem(storageKey(userId), key);
    return true;
  } catch {
    return false;
  }
}

export function removePendingKey(userId: string) {
  try {
    sessionStorage.removeItem(storageKey(userId));
  } catch {
    // Blocked storage holds nothing to remove.
  }
}
