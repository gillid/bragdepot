import { createTestAccount } from '../../services/test-accounts';
import { requireTestAccess } from '../../utils/require-test-access';

export default defineEventHandler((event) => {
  requireTestAccess(event);

  return createTestAccount(event);
});
