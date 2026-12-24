import type { H3Event } from 'h3';

// For failures that are handled, so that they still reach error tracking.
export function reportError(event: H3Event, error: unknown) {
  useNitroApp().captureError(
    error instanceof Error ? error : new Error('Unknown failure'),
    { event }
  );
}
