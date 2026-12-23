// The only custom events that can be sent: `name: { property: type }`, never content or personal data.
export type AnalyticsEvents = Record<never, never>;
