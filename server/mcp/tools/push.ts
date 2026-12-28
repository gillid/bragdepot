import { MAX_TEXT_LENGTH } from '#shared/entries/content';
import type { McpServer } from '@modelcontextprotocol/server';
import { getRequestHeader, type H3Event } from 'h3';
import { z } from 'zod';
import { track } from '../../analytics/track';
import { pushNotes } from '../../services/entries';
import { toolResult } from '../tool-result';

export function registerPushTool(
  server: McpServer,
  event: H3Event,
  userId: string
) {
  server.registerTool(
    'push',
    {
      description:
        'Save a work achievement. Push unrelated achievements separately. Say what was done, what problem it solved and the result, with scale and numbers only where they are known, for example from the current PR or diff.',
      inputSchema: z.object({
        notes: z.string().trim().min(1).max(MAX_TEXT_LENGTH),
      }),
    },
    ({ notes }) =>
      toolResult(event, 'Push failed.', async () => {
        // A header from the client's config, so the key is never an argument the model writes.
        const key = getRequestHeader(event, 'bragdepot-key');
        const added = await pushNotes(userId, key, notes);
        track(event, 'mcp_tool_called', { tool: 'push' }, userId);

        return `Saved ✓ ${added} new.`;
      })
  );
}
