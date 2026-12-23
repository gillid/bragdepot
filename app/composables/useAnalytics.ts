import type { AnalyticsEvents } from '#shared/analytics/events';
import type { FeatureFlag } from '#shared/analytics/flags';

export function useAnalytics() {
  const posthog = usePostHog();

  return {
    capture<Name extends keyof AnalyticsEvents>(
      name: Name,
      properties: AnalyticsEvents[Name]
    ) {
      posthog?.capture(name, properties);
    },
  };
}

export function useFlag(flag: FeatureFlag) {
  const enabled = useFeatureFlagEnabled(flag);
  return computed(() => enabled.value === true);
}
