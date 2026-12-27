import { deleteTestAccounts } from '../../services/test-accounts';
import { requireTestAccess } from '../../utils/require-test-access';
import { testAccountBodySchema } from '../../utils/test-account-body';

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
