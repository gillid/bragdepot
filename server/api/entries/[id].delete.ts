import { z } from 'zod';
import { requireUser } from '#features/accounts/server/require-user';
import { deleteEntry } from '#features/entries/server/delete-entry';
import { encryptionKeyHeader } from '#libs/encryption/server/key-header';

const paramsSchema = z.object({ id: z.uuid() });
// The account the page shows.
const bodySchema = z.object({ userId: z.uuid() });

export default defineEventHandler(async (event) => {
  const { id } = requireUser(event);

  const params = await getValidatedRouterParams(event, paramsSchema.safeParse);
  const body = await readValidatedBody(event, bodySchema.safeParse);
  if (!params.data || !body.data) throw createError({ statusCode: 400 });

  await deleteEntry(event, id, encryptionKeyHeader(event), {
    ...body.data,
    entryId: params.data.id,
  });

  return sendNoContent(event);
});
