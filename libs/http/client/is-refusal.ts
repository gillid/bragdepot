import type { RefusalCode } from '../shared/refusal';

// Without Zod, which nothing else in the browser loads.
function dataOf(value: unknown) {
  return typeof value === 'object' && value !== null && 'data' in value
    ? value.data
    : undefined;
}

export function isRefusal(error: unknown, ...codes: RefusalCode[]) {
  // A failed request holds the response body, which holds what the server refused with.
  const refusal = dataOf(dataOf(error));
  if (typeof refusal !== 'object' || refusal === null) return false;

  return 'code' in refusal && codes.some((code) => code === refusal.code);
}
