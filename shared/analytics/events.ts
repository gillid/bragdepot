export interface AnalyticsEvents {
  signed_up: Record<string, never>;
  signed_in: Record<string, never>;
  sign_in_started: Record<string, never>;
  sign_in_failed: {
    reason: 'cancelled' | 'refused' | 'exchange_failed';
    cause?: string;
  };
  signed_out: Record<string, never>;
  account_deleted: { $set: { account_deleted: true } };
}
