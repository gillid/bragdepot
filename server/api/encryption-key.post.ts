import { z } from 'zod';
import { replaceKey } from '#features/entries/server/replace-key';
import { requireShownAccount } from '#features/accounts/server/require-shown-account';
import { registerEncryptionKey } from '#features/encryption-keys/server/encryption-key';
import { requireUser } from '#features/accounts/server/require-user';

const key = z.string().max(100);
const bodySchema = z.object({
  // The account the page shows.
  userId: z.uuid(),
  key,
  // Absent for a first key.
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

  requireShownAccount(id, data.userId);
  if (data.replaces) {
    await replaceKey(event, id, data.key, data.replaces);
  } else {
    await registerEncryptionKey(event, id, data.key);
  }

  return sendNoContent(event);
});
