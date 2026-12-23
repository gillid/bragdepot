export interface CurrentUser {
  id: string;
  name: string;
}

// Stub until Supabase Auth lands: always logged out.
export function useCurrentUser() {
  return useState<CurrentUser | null>('current-user', () => null);
}
