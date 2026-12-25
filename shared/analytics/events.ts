export interface AnalyticsEvents {
  signed_in: Record<string, never>;
  sign_in_failed: { reason: 'cancelled' | 'refused' | 'exchange_failed' };
  signed_out: Record<string, never>;
}
