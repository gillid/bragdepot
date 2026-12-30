import { z } from 'zod';

const text = z.string().trim().min(1);

export const entryContentSchema = z.object({
  action: text,
  problem: text.optional(),
  result: text.optional(),
  // As precise as what is known, in any form: a day, week, month, quarter or year.
  occurred: text.optional(),
});

export type EntryContent = z.infer<typeof entryContentSchema>;
