import type { McpServer } from '@modelcontextprotocol/server';
import type { H3Event } from 'h3';
import { track } from '#libs/analytics/server/track';
import { Refusal } from '#features/refusals/server/refusal';
import { openEncryptionKey } from '#features/encryption-keys/server/encryption-key';
import { reportError } from '#libs/analytics/server/report-error';
import { encryptionKeyHeader } from '#libs/encryption/server/key-header';
import { refusalText } from '../refusal-text';
import { textResult } from '../tool-result';

async function keyStatus(event: H3Event, userId: string) {
  try {
    await openEncryptionKey(userId, encryptionKeyHeader(event));
    return 'Key ✓';
  } catch (error) {
    if (error instanceof Refusal) return refusalText(error);
    reportError(event, error);
    return 'The key could not be checked.';
  }
}

export function registerPingTool(
  server: McpServer,
  event: H3Event,
  userId: string
) {
  server.registerTool(
    'ping',
    {
      description:
        'Check that the connection to BragDepot works, and that the encryption key is the right one.',
      annotations: { readOnlyHint: true },
    },
    async () => {
      const status = await keyStatus(event, userId);
      track(event, 'mcp_tool_called', { tool: 'ping' }, userId);

      return textResult(`Connected ✓ ${status}`);
    }
  );
}
