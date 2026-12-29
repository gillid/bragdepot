import { z } from 'zod';
import { deleteAccount } from '#features/accounts/server/account';
import { requireUser } from '#features/accounts/server/require-user';

const bodySchema = z.object({ userId: z.uuid() });

export default defineEventHandler(async (event) => {
  const { id } = requireUser(event);

  const { data } = await readValidatedBody(event, bodySchema.safeParse);
  if (!data) throw createError({ statusCode: 400 });

  await deleteAccount(event, id, data.userId);

  return sendNoContent(event);
});
