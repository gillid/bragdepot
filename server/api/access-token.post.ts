import { z } from 'zod';
import { generateAccessToken } from '#features/access-tokens/server/access-tokens';
import { requireUser } from '#features/accounts/server/require-user';

const bodySchema = z.object({ userId: z.uuid(), replace: z.boolean() });

export default defineEventHandler(async (event) => {
  const { id } = requireUser(event);

  const { data } = await readValidatedBody(event, bodySchema.safeParse);
  if (!data) throw createError({ statusCode: 400 });

  return { token: await generateAccessToken(event, id, data) };
});
