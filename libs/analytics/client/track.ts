import posthog from 'posthog-js';
import type { BrowserEvents } from './events';

export function trackInBrowser<Name extends keyof BrowserEvents>(
  name: Name,
  properties: BrowserEvents[Name]
) {
  // Never set up without a project token.
  if (posthog.__loaded) posthog.capture(name, properties);
}
