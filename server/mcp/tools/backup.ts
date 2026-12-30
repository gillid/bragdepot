import type { McpServer } from '@modelcontextprotocol/server';
import { getRequestURL, type H3Event } from 'h3';
import { track } from '#libs/analytics/server/track';
import { ENCRYPTION_KEY_HEADER } from '#libs/encryption/shared/key-header';
import { textResult } from '../tool-result';

// How to request the file rather than the entries, so that they need not pass through the model.
function instructions(origin: string) {
  const url = `${origin}/api/backup`;
  // Dated, so that a later backup does not overwrite a good one.
  const time = new Date().toISOString().slice(0, 19).replaceAll(':', '-');

  return [
    'A complete backup is every entry, decrypted, in one JSON file. It can be restored on the Backup page of the web app.',
    '',
    `To download it, send GET ${url} with the headers "Authorization: Bearer <your-token>" and "${ENCRYPTION_KEY_HEADER}: <your-key>", with the same token and key as this connection. The response body is the file. For example:`,
    '',
    `curl -fsS -H "Authorization: Bearer <your-token>" -H "${ENCRYPTION_KEY_HEADER}: <your-key>" -o <folder>/bragdepot-backup-${time}.json ${url}`,
    '',
    'Errors: 401 wrong token, 400 or 403 wrong key, 409 no key set up, 429 too many calls, so wait a few seconds.',
    '',
    'Recommendations: save the response straight to a file, which keeps the entries out of the conversation. The file is decrypted, so keep it outside code repositories.',
  ].join('\n');
}

export function registerBackupTool(
  server: McpServer,
  event: H3Event,
  userId: string
) {
  server.registerTool(
    'backup',
    {
      description:
        'How to download a complete backup of all entries, decrypted, as one JSON file. Recommended over pull when the user wants a backup or an export file.',
      annotations: { readOnlyHint: true },
    },
    () => {
      track(event, 'mcp_tool_called', { tool: 'backup' }, userId);

      return textResult(instructions(getRequestURL(event).origin));
    }
  );
}
