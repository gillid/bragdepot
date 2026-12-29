import { createError } from 'h3';

// Another tab may have signed in as someone else since the page loaded.
export function requireShownAccount(userId: string, shownUserId: string) {
  if (shownUserId !== userId) {
    throw createError({ statusCode: 409, statusMessage: 'Account changed' });
  }
}
