import type { H3Event } from 'h3';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { track } from '#libs/analytics/server/track';
import { Refusal } from '#libs/http/server/refusal';
import { reportError } from '#libs/analytics/server/report-error';
import { toolResult } from './tool-result';
import { ModelError } from '#libs/ai/server/model-call';

vi.mock('#libs/analytics/server/report-error', () => ({
  reportError: vi.fn(),
}));
vi.mock('#libs/analytics/server/track', () => ({ track: vi.fn() }));

// Only the mocked collaborators read the event.
const event = {} as H3Event;

const failing = (error: Error) =>
  toolResult(event, { tool: 'push', userId: 'user' }, () =>
    Promise.reject(error)
  );

afterEach(() => {
  vi.clearAllMocks();
});

describe('a failed tool call', () => {
  it('says what the caller can put right', async () => {
    const refusal = new Refusal('wrong_key', 'Wrong encryption key.', 403);

    expect(await failing(refusal)).toEqual({
      content: [{ type: 'text', text: 'Wrong encryption key. Push failed.' }],
      isError: true,
    });
    expect(reportError).not.toHaveBeenCalled();
    expect(track).toHaveBeenCalledExactlyOnceWith(
      event,
      'mcp_call_refused',
      { tool: 'push', reason: 'wrong_key' },
      'user'
    );
  });

  it('says that a failed model saved nothing, and reports it', async () => {
    const failure = new ModelError('TimeoutError');

    expect(await failing(failure)).toEqual({
      content: [
        {
          type: 'text',
          text: 'The model failed. Nothing was saved. Try again. Push failed.',
        },
      ],
      isError: true,
    });
    expect(reportError).toHaveBeenCalledWith(event, failure);
  });

  it('reports other failures without repeating them', async () => {
    const failure = new Error('Failed query with params');

    expect(await failing(failure)).toEqual({
      content: [{ type: 'text', text: 'Something went wrong. Push failed.' }],
      isError: true,
    });
    expect(reportError).toHaveBeenCalledWith(event, failure);
    expect(track).not.toHaveBeenCalled();
  });
});
