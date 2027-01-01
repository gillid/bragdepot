import type { H3Event } from 'h3';
import { expect, it, vi } from 'vitest';
import { track } from '#libs/analytics/server/track';
import { trackModelCall } from './track-model-call';

vi.mock('#libs/analytics/server/track', () => ({ track: vi.fn() }));

// Only the mocked collaborator reads the event.
const event = {} as H3Event;

it('reports a failed request with its latency in seconds', () => {
  trackModelCall(
    event,
    { model: 'vendor/model', durationMs: 5000, errorName: 'TimeoutError' },
    { userId: 'user', traceId: 'trace', step: 'push_draft' }
  );

  expect(track).toHaveBeenCalledExactlyOnceWith(
    event,
    '$ai_generation',
    expect.objectContaining({
      $ai_model: 'vendor/model',
      $ai_provider: 'gateway',
      $ai_latency: 5,
      $ai_is_error: true,
      $ai_error: 'TimeoutError',
    }),
    'user'
  );
});
