declare module '#app' {
  interface PageMeta {
    /** Shows the account sidebar beside the content on wide screens. */
    sidebar?: boolean;
    /** Lets the content use the whole frame instead of the reading column. */
    wide?: boolean;
  }
}

export {};
