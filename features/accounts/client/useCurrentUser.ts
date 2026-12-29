import type { CurrentUser } from '../shared/auth';

// Filled during server rendering by plugins/current-user.server.ts.
export function useCurrentUser() {
  return useState<CurrentUser | null>('current-user', () => null);
}
