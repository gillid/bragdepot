import type { CurrentUser } from '#libs/http/shared/current-user';

// Filled during server rendering by app/plugins/current-user.server.ts.
export function useCurrentUser() {
  return useState<CurrentUser | null>('current-user', () => null);
}
