import { setTimeout as sleep } from 'node:timers/promises';
import { isRateLimited } from '#libs/ai/server/model-call';

const WAITS_MS = [2000, 5000, 10_000];

// Cases run side by side, so a provider may refuse a call for a moment.
export async function retryRateLimited<Result>(
  call: () => Promise<Result>
): Promise<Result> {
  for (const wait of WAITS_MS) {
    try {
      return await call();
    } catch (error) {
      if (!isRateLimited(error)) throw error;
      await sleep(wait);
    }
  }

  return call();
}
