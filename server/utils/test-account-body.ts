import { z } from 'zod';

// A tag only narrows among marked accounts, so it can never reach a real one.
export const testAccountBodySchema = z.object({ tag: z.uuid() });

export const newTestAccountBodySchema = testAccountBodySchema.extend({
  // An MCP test has no browser, so it needs a token instead of a session.
  mcp: z.boolean().optional(),
  // Seeding reaches the weekly limit without hundreds of calls.
  seedEntries: z.number().int().min(0).max(200).optional(),
  seedDaysAgo: z.number().int().min(0).max(30).optional(),
});
