import { deleteAccount } from '../services/accounts';
import { requireUser } from '../utils/require-user';

export default defineEventHandler(async (event) => {
  const { id } = requireUser(event);

  await deleteAccount(event, id);

  return sendNoContent(event);
});
