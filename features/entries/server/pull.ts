import { openEncryptionKey } from '#features/encryption-keys/server/encryption-key';
import { takeCall } from '#features/limits/server/limits';
import { insertUsage } from '#features/limits/server/queries';
import { readOpenEntries } from './read-entries';

export async function pullEntries(userId: string, keyText: string | undefined) {
  await takeCall(userId);
  const key = await openEncryptionKey(userId, keyText);
  const found = await readOpenEntries(userId, key);
  await insertUsage(userId, 'pull');

  return found;
}
