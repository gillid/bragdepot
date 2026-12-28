import { z } from 'zod';

// A tag only narrows among marked accounts, so it can never reach a real one.
export const testAccountBodySchema = z.object({ tag: z.uuid() });

export const newTestAccountBodySchema = testAccountBodySchema.extend({
  // Also asks for what an MCP client needs, for tests that use no browser.
  mcp: z.boolean().optional(),
});
