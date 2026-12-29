import type { McpServer } from '@modelcontextprotocol/server';
import type { H3Event } from 'h3';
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
        'Read all saved work achievements as JSON, oldest first and unframed. Frame them yourself for reviews, CVs and the like. Entries are only ever added, so where two overlap or disagree, the newer one wins.',
      annotations: { readOnlyHint: true },
    },
    () =>
      toolResult(event, { tool: 'pull', userId }, async () => {
        const key = encryptionKeyHeader(event);
        const found = await pullEntries(userId, key);
        track(event, 'mcp_tool_called', { tool: 'pull' }, userId);

        return JSON.stringify(found);
      })
  );
}
