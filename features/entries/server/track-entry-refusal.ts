import type { H3Event } from 'h3';
import { track } from '#libs/analytics/server/track';
import { Refusal } from '#libs/http/server/refusal';

export async function trackEntryRefusal<Result>(
  event: H3Event,
  userId: string,
  action: 'view' | 'update' | 'delete',
  run: () => Promise<Result>
) {
  try {
    return await run();
  } catch (error) {
    if (error instanceof Refusal) {
      track(event, 'entry_refused', { action, reason: error.code }, userId);
    }
    throw error;
  }
}
