export interface AnalyticsEvents {
  signed_up: Record<string, never>;
  signed_in: Record<string, never>;
  sign_in_failed: { reason: 'cancelled' | 'refused' | 'exchange_failed' };
  signed_out: Record<string, never>;
}
