import type { McpServer } from '@modelcontextprotocol/server';
import { getRequestURL, type H3Event } from 'h3';
import { track } from '#libs/analytics/server/track';
import { ENCRYPTION_KEY_HEADER } from '#libs/encryption/shared/key-header';
import { textResult } from '../tool-result';

// A command rather than the entries, so that they stay out of the model's context.
function instructions(origin: string) {
  // Dated, so that a later backup does not overwrite a good one.
  const time = new Date().toISOString().slice(0, 19).replaceAll(':', '-');

  return [
    'Save all entries, decrypted, to one JSON file with this command. Take the token and key from your BragDepot MCP configuration, and print neither them nor the file.',
    '',
    `curl -fsS -H "Authorization: Bearer <your-token>" -H "${ENCRYPTION_KEY_HEADER}: <your-key>" -o "$HOME/bragdepot-backup-${time}.json" ${origin}/api/backup`,
    'In Windows PowerShell, write curl.exe, as curl is something else there.',
    '',
    'A failed command prints the status: 401 the token is wrong, 400 or 403 the key is, 409 no key is set up, 429 wait a few seconds.',
    'It saves to the home folder: keep the file out of repositories. Restore it on the Backup page of the web app.',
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
        'Get the command that downloads a complete backup of all entries to a file. Use this rather than pull when the user wants a backup or an export file.',
      annotations: { readOnlyHint: true },
    },
    () => {
      track(event, 'mcp_tool_called', { tool: 'backup' }, userId);

      return textResult(instructions(getRequestURL(event).origin));
    }
  );
}
