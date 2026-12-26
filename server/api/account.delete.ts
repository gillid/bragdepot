import { deleteAccount } from '../services/accounts';

export default defineEventHandler(async (event) => {
  const { user } = event.context;
  if (!user) throw createError({ statusCode: 401 });

  await deleteAccount(event, user.id);

  return sendNoContent(event);
});
