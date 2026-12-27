import { deleteTestAccounts } from '../../services/test-accounts';
import { requireTestAccess } from '../../utils/require-test-access';

export default defineEventHandler(async (event) => {
  requireTestAccess(event);

  await deleteTestAccounts();

  return sendNoContent(event);
});
