import { z } from 'zod';
import { BACKUP_FORMAT, BACKUP_VERSION } from '../shared/backup';
import { entryContentSchema } from '../shared/content';

const backupEntrySchema = entryContentSchema.extend({
  createdAt: z.iso.datetime({ offset: true }),
  editedAt: z.iso.datetime({ offset: true }).optional(),
});

export const backupSchema = z.object({
  format: z.literal(BACKUP_FORMAT),
  version: z.literal(BACKUP_VERSION),
  exportedAt: z.iso.datetime({ offset: true }),
  entries: z.array(backupEntrySchema),
});

export type Backup = z.infer<typeof backupSchema>;
