import type { McpServer } from '@modelcontextprotocol/server';
import type { H3Event } from 'h3';
import { z } from 'zod';
import { track } from '#libs/analytics/server/track';
import { pullEntries } from '#features/entries/server/pull';
import { encryptionKeyHeader } from '#libs/encryption/server/key-header';
import { toolResult } from '../tool-result';

export function registerPullTool(
  server: McpServer,
  event: H3Event,
  userId: string
) {
  server.registerTool(
    'pull',
    {
      description:
        'Read all saved work achievements as JSON, oldest first and unframed. Frame them yourself for reviews, CVs and the like. Agents only add entries, but the user can edit or delete them in the web app. Set metadata to also get when an entry was edited. Where two overlap or disagree, the newer one usually wins.',
      inputSchema: z.object({ metadata: z.boolean().optional() }),
      annotations: { readOnlyHint: true },
    },
    ({ metadata }) =>
      toolResult(event, { tool: 'pull', userId }, async () => {
        const key = encryptionKeyHeader(event);
        const found = await pullEntries(userId, key);
        track(
          event,
          'mcp_tool_called',
          { tool: 'pull', metadata: Boolean(metadata) },
          userId
        );

        return JSON.stringify(
          metadata ? found : found.map(({ editedAt: _, ...entry }) => entry)
        );
      })
  );
}
