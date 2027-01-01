import type { H3Event } from 'h3';
import { track } from '#libs/analytics/server/track';
import { pullEntries } from './pull';
import { trackEntryRefusal } from './track-entry-refusal';

// A raw pull for the web app, counted and limited as one.
export function viewEntries(
  event: H3Event,
  userId: string,
  keyText: string | undefined
) {
  return trackEntryRefusal(event, userId, 'view', async () => {
    const found = await pullEntries(userId, keyText);
    track(event, 'entries_viewed', { entries: found.length }, userId);

    return found;
  });
}
