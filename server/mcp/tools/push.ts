import { randomUUID } from 'node:crypto';
import { MAX_NOTES_LENGTH } from '#features/limits/shared/limits';
import type { McpServer } from '@modelcontextprotocol/server';
import type { H3Event } from 'h3';
import { z } from 'zod';
import { trackModelCall } from '#libs/ai/server/track-model-call';
import { track } from '#libs/analytics/server/track';
import { pushNotes } from '#features/entries/server/push';
import { encryptionKeyHeader } from '#libs/encryption/server/key-header';
import { toolResult } from '../tool-result';
import { pushReply } from '../push-reply';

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
        const traceId = randomUUID();
        const { saved, actionless } = await pushNotes(
          userId,
          key,
          notes,
          (call) =>
            trackModelCall(event, call, { userId, traceId, step: 'push_draft' })
        );
        const properties = {
          tool: 'push' as const,
          added: saved.length,
          lacks: [...new Set(saved.flatMap(({ lacks }) => lacks))],
        };
        track(event, 'mcp_tool_called', properties, userId);

        return pushReply(saved, actionless);
      })
  );
}
