import type { CallToolResult } from '@modelcontextprotocol/server';
import type { H3Event } from 'h3';
import { CallerError } from '../services/caller-error';
import { reportError } from '../utils/report-error';

export function textResult(text: string): CallToolResult {
  return { content: [{ type: 'text', text }] };
}

// The SDK sends a thrown message to the client, and a database error quotes its query.
export async function toolResult(
  event: H3Event,
  failure: string,
  run: () => Promise<string>
) {
  try {
    return textResult(await run());
  } catch (error) {
    const isForCaller = error instanceof CallerError;
    if (!isForCaller) reportError(event, error);
    const reason = isForCaller ? error.message : 'Something went wrong.';

    return { ...textResult(`${reason} ${failure}`), isError: true };
  }
}
