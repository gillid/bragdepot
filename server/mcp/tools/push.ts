import { MAX_NOTES_LENGTH } from '#features/entries/server/content';
import type { McpServer } from '@modelcontextprotocol/server';
import type { H3Event } from 'h3';
import { z } from 'zod';
import { track } from '#libs/analytics/server/track';
import { pushNotes } from '#features/entries/server/push';
import { encryptionKeyHeader } from '#libs/encryption/server/key-header';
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
        'Save a work achievement. Push unrelated achievements separately. Say what was done, what problem it solved and the result, with scale and numbers only where they are known, for example from the current PR or diff. Name the employer or project where that matters, and when it happened if not just now.',
      inputSchema: z.object({
        // Only advertised here: the service refuses, so that the refusal is counted.
        notes: z.string().trim().min(1).meta({ maxLength: MAX_NOTES_LENGTH }),
      }),
      annotations: { destructiveHint: false },
    },
    ({ notes }) =>
      toolResult(event, { tool: 'push', userId }, async () => {
        const key = encryptionKeyHeader(event);
        const added = await pushNotes(userId, key, notes);
        track(event, 'mcp_tool_called', { tool: 'push' }, userId);

        return `Saved ✓ ${added} new.`;
      })
  );
}
