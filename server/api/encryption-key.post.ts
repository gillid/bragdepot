import { z } from 'zod';
import { saveEncryptionKey } from '../services/save-encryption-key';
import { requireUser } from '#features/accounts/server/require-user';

const key = z.string().max(100);
const bodySchema = z.object({
  userId: z.uuid(),
  key,
  replaces: z
    .union([
      // Typed by hand, so too long is a wrong key rather than a broken request.
      z.object({ currentKey: z.string().max(10_000) }),
      z.object({ discardEntries: z.literal(true) }),
    ])
    .optional(),
});

export default defineEventHandler(async (event) => {
  const { id } = requireUser(event);

  const { data } = await readValidatedBody(event, bodySchema.safeParse);
  if (!data) throw createError({ statusCode: 400 });

  await saveEncryptionKey(event, id, data);

  return sendNoContent(event);
});
