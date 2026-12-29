import {
  createTestAccount,
  createTestCredentials,
  signInTestAccount,
} from '#features/test-accounts/server/test-accounts';
import { requireTestAccess } from '#features/test-accounts/server/require-test-access';
import { newTestAccountBodySchema } from '#features/test-accounts/server/test-account-body';

export default defineEventHandler(async (event) => {
  requireTestAccess(event);

  const { data } = await readValidatedBody(
    event,
    newTestAccountBodySchema.safeParse
  );
  if (!data) throw createError({ statusCode: 400 });

  const { id, email } = await createTestAccount(event, data.tag);
  // An MCP client has no use for a session, and Supabase rate limits sign-ins.
  if (data.mcp) return createTestCredentials(event, id, data);

  await signInTestAccount(event, email);

  return sendNoContent(event);
});
