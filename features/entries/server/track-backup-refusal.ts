import type { H3Event } from 'h3';
import { track } from '#libs/analytics/server/track';
import { reportRefusal } from './report-refusal';

export function trackBackupRefusal<Result>(
  event: H3Event,
  userId: string,
  action: 'export' | 'restore',
  run: () => Promise<Result>
) {
  return reportRefusal(
    (reason) => track(event, 'backup_refused', { action, reason }, userId),
    run
  );
}
