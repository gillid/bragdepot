import { authenticateAccessToken } from '#features/access-tokens/server/access-tokens';
import { requireUser } from '#features/accounts/server/require-user';
import { exportBackup } from '#features/entries/server/export-backup';
import { encryptionKeyHeader } from '#libs/encryption/server/key-header';

export default defineEventHandler(async (event) => {
  // The entries are decrypted, so nothing on the way may keep them.
  setResponseHeader(event, 'Cache-Control', 'no-store');
  const key = encryptionKeyHeader(event);

  // The web app sends its session, an agent its access token.
  const authorization = getRequestHeader(event, 'authorization');
  if (!authorization) {
    return exportBackup(event, requireUser(event).id, key, 'web');
  }
  const userId = await authenticateAccessToken(authorization);
  if (!userId) throw createError({ statusCode: 401 });

  return exportBackup(event, userId, key, 'agent');
});
