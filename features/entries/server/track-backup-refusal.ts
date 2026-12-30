import type { H3Event } from 'h3';
import { track } from '#libs/analytics/server/track';
import { Refusal } from '#libs/http/server/refusal';

export async function trackBackupRefusal<Result>(
  event: H3Event,
  userId: string,
  action: 'export' | 'restore',
  run: () => Promise<Result>
) {
  try {
    return await run();
  } catch (error) {
    if (error instanceof Refusal) {
      track(event, 'backup_refused', { action, reason: error.code }, userId);
    }
    throw error;
  }
}
