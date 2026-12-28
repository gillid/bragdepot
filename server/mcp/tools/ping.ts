import type { McpServer } from '@modelcontextprotocol/server';
import type { H3Event } from 'h3';
import { track } from '../../analytics/track';

export function registerPingTool(
  server: McpServer,
  event: H3Event,
  userId: string
) {
  server.registerTool(
    'ping',
    {
      description: 'Check that the connection to BragDepot works.',
      annotations: { readOnlyHint: true },
    },
    () => {
      track(event, 'mcp_tool_called', { tool: 'ping' }, userId);

      return { content: [{ type: 'text', text: 'Connected ✓' }] };
    }
  );
}
