export interface CurrentUser {
  id: string;
  name: string;
}

declare module 'h3' {
  interface H3EventContext {
    user?: CurrentUser;
    // The session could not be checked, which is not the same as having none.
    authUnavailable?: boolean;
  }
}
