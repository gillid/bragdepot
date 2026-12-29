import type { CallToolResult } from '@modelcontextprotocol/server';
import type { H3Event } from 'h3';
import { track } from '#libs/analytics/server/track';
import { Refusal } from '#features/refusals/server/refusal';
import { refusalText } from './refusal-text';
import { reportError } from '#libs/analytics/server/report-error';

export function textResult(text: string): CallToolResult {
  return { content: [{ type: 'text', text }] };
}

const FAILURES = { push: 'Push failed.', pull: 'Pull failed.' };

// The SDK sends a thrown message to the client, and a database error quotes its query.
export async function toolResult(
  event: H3Event,
  { tool, userId }: { tool: keyof typeof FAILURES; userId: string },
  run: () => Promise<string>
) {
  try {
    return textResult(await run());
  } catch (error) {
    const isForCaller = error instanceof Refusal;
    if (isForCaller) {
      const properties = { tool, reason: error.reason };
      track(event, 'mcp_call_refused', properties, userId);
    } else {
      reportError(event, error);
    }
    const reason = isForCaller ? refusalText(error) : 'Something went wrong.';

    return { ...textResult(`${reason} ${FAILURES[tool]}`), isError: true };
  }
}
