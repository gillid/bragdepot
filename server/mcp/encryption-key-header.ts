import { getRequestHeader, type H3Event } from 'h3';

// A header from the client's config, so the key is never an argument the model writes.
export function encryptionKeyHeader(event: H3Event) {
  return getRequestHeader(event, 'bragdepot-key');
}
