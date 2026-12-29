import { encryptionKeyHeader } from '#libs/encryption/server/key-header';
import { describeEncryptionKey } from '#features/encryption-keys/server/encryption-key';
import { requireUser } from '#features/accounts/server/require-user';

export default defineEventHandler((event) => {
  const { id } = requireUser(event);

  return describeEncryptionKey(id, encryptionKeyHeader(event));
});
