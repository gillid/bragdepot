import { requireUser } from '#features/accounts/server/require-user';
import { viewEntries } from '#features/entries/server/view-entries';
import { encryptionKeyHeader } from '#libs/encryption/server/key-header';

export default defineEventHandler(async (event) => {
  // The entries are decrypted, so nothing on the way may keep them.
  setResponseHeader(event, 'Cache-Control', 'no-store');
  const { id } = requireUser(event);

  return viewEntries(event, id, encryptionKeyHeader(event));
});
