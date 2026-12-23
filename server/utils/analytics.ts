import { getPostHogServerClient } from '@posthog/nuxt/server';
import type { H3Event } from 'h3';
import type { AnalyticsEvents } from '#shared/analytics/events';
import type { FeatureFlag } from '#shared/analytics/flags';

// The browser's id, so anonymous server activity joins the same person. It
// comes from a cookie the client controls: never use it to authorize anything.
function visitorId(event: H3Event) {
  const { publicKey } = useRuntimeConfig(event).public.posthog;
  return parseVisitorId(getCookie(event, `ph_${publicKey}_posthog`));
}

export function captureServerEvent<Name extends keyof AnalyticsEvents>(
  event: H3Event,
  name: Name,
  properties: AnalyticsEvents[Name],
  userId?: string
) {
  const distinctId = userId ?? visitorId(event);
  const delivery = getPostHogServerClient()?.captureImmediate({
    distinctId,
    event: name,
    properties,
  });
  // Keeps a serverless instance alive for delivery without delaying the response.
  if (delivery) event.waitUntil(delivery.catch(() => {}));
}

export async function isFlagEnabled(
  event: H3Event,
  flag: FeatureFlag,
  userId?: string
) {
  const distinctId = userId ?? visitorId(event);
  if (!distinctId) return false;
  try {
    const flags = await getPostHogServerClient()?.evaluateFlags(distinctId, {
      flagKeys: [flag],
    });
    return flags?.isEnabled(flag) ?? false;
  } catch {
    return false;
  }
}
