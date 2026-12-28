import type { H3Event } from 'h3';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CallerError } from '../services/caller-error';
import { reportError } from '../utils/report-error';
import { toolResult } from './tool-result';

vi.mock('../utils/report-error', () => ({ reportError: vi.fn() }));

// Only the mocked error reporting reads the event.
const event = {} as H3Event;

const failing = (error: Error) =>
  toolResult(event, 'Push failed.', () => Promise.reject(error));

afterEach(() => {
  vi.clearAllMocks();
});

describe('a failed tool call', () => {
  it('says what the caller can put right', async () => {
    expect(await failing(new CallerError('Wrong encryption key.'))).toEqual({
      content: [{ type: 'text', text: 'Wrong encryption key. Push failed.' }],
      isError: true,
    });
    expect(reportError).not.toHaveBeenCalled();
  });

  it('reports other failures without repeating them', async () => {
    const failure = new Error('Failed query with params');

    expect(await failing(failure)).toEqual({
      content: [{ type: 'text', text: 'Something went wrong. Push failed.' }],
      isError: true,
    });
    expect(reportError).toHaveBeenCalledWith(event, failure);
  });
});
