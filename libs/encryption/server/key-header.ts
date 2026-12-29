import { getRequestHeader, type H3Event } from 'h3';
import { ENCRYPTION_KEY_HEADER } from '../shared/key-header';

// A header from the client's config, so the key is never an argument the model writes.
export function encryptionKeyHeader(event: H3Event) {
  return getRequestHeader(event, ENCRYPTION_KEY_HEADER);
}
