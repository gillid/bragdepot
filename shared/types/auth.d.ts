export interface CurrentUser {
  id: string;
  name: string;
}

declare module 'h3' {
  interface H3EventContext {
    user?: CurrentUser;
    visitorId?: string;
  }
}
