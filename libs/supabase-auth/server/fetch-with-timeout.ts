const REQUEST_TIMEOUT_MS = 5_000;

// A stalled connection would otherwise hold the request until the function limit.
export const fetchWithTimeout: typeof fetch = (input, init) =>
  fetch(input, {
    ...init,
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
