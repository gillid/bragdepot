import { z } from 'zod';
import { requireUser } from '#features/accounts/server/require-user';
import { backupSchema } from '#features/entries/server/backup-schema';
import { restoreBackup } from '#features/entries/server/restore-backup';
import { encryptionKeyHeader } from '#libs/encryption/server/key-header';

const bodySchema = z.object({
  // The account the page shows.
  userId: z.uuid(),
  backup: backupSchema,
});

export default defineEventHandler(async (event) => {
  const { id } = requireUser(event);

  const { data } = await readValidatedBody(event, bodySchema.safeParse);
  if (!data) throw createError({ statusCode: 400 });

  await restoreBackup(event, id, encryptionKeyHeader(event), data);

  return sendNoContent(event);
});
