import { McpServer } from '@modelcontextprotocol/server';
import type { H3Event } from 'h3';
import { registerPingTool } from './tools/ping';

export function createMcpServer(event: H3Event, userId: string) {
  const server = new McpServer(
    { name: 'bragdepot', version: '0.0.0' },
    // Stateless, so there is nobody to tell that the list changed.
    { capabilities: { tools: { listChanged: false } } }
  );

  registerPingTool(server, event, userId);

  return server;
}
