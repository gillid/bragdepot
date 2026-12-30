import { McpServer } from '@modelcontextprotocol/server';
import type { H3Event } from 'h3';
import { registerBackupTool } from './tools/backup';
import { registerPingTool } from './tools/ping';
import { registerPullTool } from './tools/pull';
import { registerPushTool } from './tools/push';

export function createMcpServer(event: H3Event, userId: string) {
  const server = new McpServer(
    { name: 'bragdepot', version: '0.0.0' },
    // Stateless, so there is nobody to tell that the list changed.
    { capabilities: { tools: { listChanged: false } } }
  );

  registerPingTool(server, event, userId);
  registerPushTool(server, event, userId);
  registerPullTool(server, event, userId);
  registerBackupTool(server, event, userId);

  return server;
}
