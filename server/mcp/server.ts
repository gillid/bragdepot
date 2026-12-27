import { McpServer } from '@modelcontextprotocol/server';
import type { H3Event } from 'h3';
import { track } from '../analytics/track';

export function createMcpServer(event: H3Event, userId: string) {
  const server = new McpServer(
    { name: 'bragdepot', version: '0.0.0' },
    // Stateless, so there is nobody to tell that the list changed.
    { capabilities: { tools: { listChanged: false } } }
  );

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

  return server;
}
