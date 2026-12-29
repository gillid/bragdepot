import type { Refusal } from '#features/refusals/server/refusal';
import { ENCRYPTION_KEY_HEADER } from '#libs/encryption/shared/key-header';

// An agent sends the key as a header, which only this surface knows.
export function refusalText({ reason, message }: Refusal) {
  return reason === 'missing_key'
    ? `${message} Send it in the ${ENCRYPTION_KEY_HEADER} header.`
    : message;
}
