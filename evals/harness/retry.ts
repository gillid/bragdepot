import { setTimeout as sleep } from 'node:timers/promises';

const WAITS_MS = [2000, 5000, 10_000];

// Cases run side by side, so a provider may refuse a call for a moment.
export async function retryWhile<Result>(
  call: () => Promise<Result>,
  isRefused: (result: Result) => boolean,
  waitsMs = WAITS_MS
) {
  let result = await call();
  for (const wait of waitsMs) {
    if (!isRefused(result)) break;
    await sleep(wait);
    result = await call();
  }

  return result;
}
