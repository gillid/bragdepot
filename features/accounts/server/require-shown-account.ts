import { Refusal } from '#libs/http/server/refusal';

// Another tab may have signed in as someone else since the page loaded.
export function requireShownAccount(userId: string, shownUserId: string) {
  if (shownUserId !== userId) {
    throw new Refusal('account_changed', 'The account changed.', 409);
  }
}
