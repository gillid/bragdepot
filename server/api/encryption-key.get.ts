import { readEncryptionKeyHash } from '../db/encryption-keys';
import { requireUser } from '../utils/require-user';

export default defineEventHandler(async (event) => {
  const { id } = requireUser(event);

  return { exists: Boolean(await readEncryptionKeyHash(id)) };
});
