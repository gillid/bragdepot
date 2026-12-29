// A new key is kept here from before it is sent until it has been copied,
// so that no lost answer, reload or crash takes the only copy.
export interface PendingKey {
  key: string;
  // Whether the server is known to have taken it.
  isConfirmed: boolean;
}

const storageKey = (userId: string) => `bragdepot:new-key:${userId}`;

function isPendingKey(value: unknown): value is PendingKey {
  return (
    typeof value === 'object' &&
    value !== null &&
    'key' in value &&
    typeof value.key === 'string' &&
    'isConfirmed' in value &&
    typeof value.isConfirmed === 'boolean'
  );
}

export function readPendingKey(userId: string) {
  try {
    const value: unknown = JSON.parse(
      localStorage.getItem(storageKey(userId)) ?? 'null'
    );

    return isPendingKey(value) ? value : undefined;
  } catch {
    return undefined;
  }
}

// False when the browser keeps nothing, as with storage blocked or full.
export function writePendingKey(userId: string, pending: PendingKey) {
  try {
    localStorage.setItem(storageKey(userId), JSON.stringify(pending));
    return true;
  } catch {
    return false;
  }
}

export function removePendingKey(userId: string) {
  try {
    localStorage.removeItem(storageKey(userId));
  } catch {
    // Blocked storage holds nothing to remove.
  }
}
