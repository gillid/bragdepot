// 256 random bits as base64url. Runs in the browser, so that the server never makes a user's key.
export function createEncryptionKey() {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  const encoded = btoa(String.fromCharCode(...bytes))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replaceAll('=', '');

  return `bdk_${encoded}`;
}
