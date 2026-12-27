import { z } from 'zod';
import { deleteTestAccount } from '../../services/test-accounts';
import { requireTestAccess } from '../../utils/require-test-access';

const bodySchema = z.object({ userId: z.uuid() });

export default defineEventHandler(async (event) => {
  requireTestAccess(event);

  const { data } = await readValidatedBody(event, bodySchema.safeParse);
  if (!data) throw createError({ statusCode: 400 });

  await deleteTestAccount(event, data.userId);

  return sendNoContent(event);
});
