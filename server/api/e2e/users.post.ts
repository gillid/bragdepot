import {
  createTestAccount,
  createTestCredentials,
} from '../../services/test-accounts';
import { requireTestAccess } from '../../utils/require-test-access';
import { newTestAccountBodySchema } from '../../utils/test-account-body';

export default defineEventHandler(async (event) => {
  requireTestAccess(event);

  const { data } = await readValidatedBody(
    event,
    newTestAccountBodySchema.safeParse
  );
  if (!data) throw createError({ statusCode: 400 });

  const userId = await createTestAccount(event, data.tag);
  if (!data.mcp) return sendNoContent(event);

  return createTestCredentials(event, userId);
});
