import { z } from 'zod';
import { requireUser } from '#features/accounts/server/require-user';
import { updateEntry } from '#features/entries/server/update-entry';
import { entryContentSchema } from '#features/entries/shared/content';
import { encryptionKeyHeader } from '#libs/encryption/server/key-header';

const paramsSchema = z.object({ id: z.uuid() });
const bodySchema = z.object({
  // The account the page shows.
  userId: z.uuid(),
  content: entryContentSchema,
});

export default defineEventHandler(async (event) => {
  const { id } = requireUser(event);

  const params = await getValidatedRouterParams(event, paramsSchema.safeParse);
  const body = await readValidatedBody(event, bodySchema.safeParse);
  if (!params.data || !body.data) throw createError({ statusCode: 400 });

  await updateEntry(event, id, encryptionKeyHeader(event), {
    ...body.data,
    entryId: params.data.id,
  });

  return sendNoContent(event);
});
