import type { H3Event } from 'h3';
import { track } from '#libs/analytics/server/track';
import { reportRefusal } from './report-refusal';

export function trackEntryRefusal<Result>(
  event: H3Event,
  userId: string,
  action: 'view' | 'update' | 'delete',
  run: () => Promise<Result>
) {
  return reportRefusal(
    (reason) => track(event, 'entry_refused', { action, reason }, userId),
    run
  );
}
