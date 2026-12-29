import type { Refusal } from '#libs/http/server/refusal';
import { ENCRYPTION_KEY_HEADER } from '#libs/encryption/shared/key-header';

// An agent sends the key as a header, which only this surface knows.
export function refusalText({ code, message }: Refusal) {
  return code === 'missing_key'
    ? `${message} Send it in the ${ENCRYPTION_KEY_HEADER} header.`
    : message;
}
