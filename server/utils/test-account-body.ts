import { z } from 'zod';

// A tag only narrows among marked accounts, so it can never reach a real one.
export const testAccountBodySchema = z.object({ tag: z.uuid() });

export const newTestAccountBodySchema = testAccountBodySchema.extend({
  // An MCP test has no browser, so it needs a token instead of a session.
  mcp: z.boolean().optional(),
  // Entries the account starts with, as if just pushed.
  seedEntries: z.number().int().min(0).max(200).optional(),
  // How long ago they were pushed, for an earlier week.
  seedDaysAgo: z.number().int().min(0).max(30).optional(),
});
