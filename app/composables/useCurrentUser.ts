import type { CurrentUser } from '#shared/types/auth';

// Filled during server rendering by plugins/current-user.server.ts.
export function useCurrentUser() {
  return useState<CurrentUser | null>('current-user', () => null);
}
