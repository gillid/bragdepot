import { deleteTestAccounts } from '#features/test-accounts/server/test-accounts';
import { requireTestAccess } from '#features/test-accounts/server/require-test-access';
import { testAccountBodySchema } from '#features/test-accounts/server/test-account-body';

export default defineEventHandler(async (event) => {
  requireTestAccess(event);

  const { data } = await readValidatedBody(
    event,
    testAccountBodySchema.safeParse
  );
  if (!data) throw createError({ statusCode: 400 });

  await deleteTestAccounts(data.tag);

  return sendNoContent(event);
});
