import { encryptionKeyHeader } from '../mcp/encryption-key-header';
import { describeEncryptionKey } from '../services/encryption-key';
import { requireUser } from '../utils/require-user';

export default defineEventHandler((event) => {
  const { id } = requireUser(event);

  return describeEncryptionKey(id, encryptionKeyHeader(event));
});
