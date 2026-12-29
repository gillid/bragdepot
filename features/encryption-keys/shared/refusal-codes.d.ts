declare module '#libs/http/shared/refusal' {
  interface RefusalCodes {
    key_already_set: true;
    no_key_set: true;
    missing_key: true;
    malformed_key: true;
    wrong_key: true;
  }
}

export {};
