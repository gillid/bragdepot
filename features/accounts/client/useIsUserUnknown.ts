// True when the server could not check the session, so no user does not mean logged out.
export function useIsUserUnknown() {
  return useState('is-user-unknown', () => false);
}
