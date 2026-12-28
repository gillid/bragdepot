import { z } from 'zod';

export const MAX_NOTES_LENGTH = 4_000;
const MAX_TEXT_LENGTH = 10_000;

const text = z.string().trim().min(1).max(MAX_TEXT_LENGTH);

export const entryContentSchema = z.object({
  action: text,
  problem: text.optional(),
  result: text.optional(),
  // As precise as what is known, in any form: a day, week, month, quarter or year.
  occurred: z.string().trim().min(1).max(100).optional(),
});

export type EntryContent = z.infer<typeof entryContentSchema>;
