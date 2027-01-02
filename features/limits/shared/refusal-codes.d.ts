declare module '#libs/http/shared/refusal' {
  interface RefusalCodes {
    burst_limit: true;
    weekly_limit: true;
    entry_too_long: true;
    notes_too_long: true;
    storage_full: true;
  }
}

export {};
