import type { CallToolResult } from '@modelcontextprotocol/server';
import type { H3Event } from 'h3';
import { track } from '#libs/analytics/server/track';
import { Refusal } from '#libs/http/server/refusal';
import { ModelError } from '#libs/ai/server/model-call';
import { refusalText } from './refusal-text';
import { reportError } from '#libs/analytics/server/report-error';

export function textResult(text: string): CallToolResult {
  return { content: [{ type: 'text', text }] };
}

const FAILURES = { push: 'Push failed.', pull: 'Pull failed.' };

function failureText(error: unknown) {
  if (error instanceof Refusal) return refusalText(error);
  // A model is asked before anything is written.
  if (error instanceof ModelError) {
    return 'The model failed. Nothing was saved. Try again.';
  }

  return 'Something went wrong.';
}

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
      const properties = { tool, reason: error.code };
      track(event, 'mcp_call_refused', properties, userId);
    } else {
      reportError(event, error);
    }
    const text = `${failureText(error)} ${FAILURES[tool]}`;

    return { ...textResult(text), isError: true };
  }
}
