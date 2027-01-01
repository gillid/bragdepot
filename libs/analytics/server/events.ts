import type { RefusalCode } from '#libs/http/shared/refusal';

// The error parameters are the caller's text, so only known values are recorded.
export const REFUSAL_CAUSES = [
  'access_denied',
  'invalid_request',
  'invalid_scope',
  'server_error',
  'temporarily_unavailable',
  'unauthorized_client',
  'unsupported_response_type',
  'bad_oauth_callback',
  'bad_oauth_state',
  'provider_disabled',
  'provider_email_needs_verification',
  'signup_disabled',
  'unexpected_failure',
  'user_banned',
  'validation_failed',
] as const;

export interface AnalyticsEvents {
  signed_up: Record<string, never>;
  signed_in: Record<string, never>;
  sign_in_started: Record<string, never>;
  sign_in_failed: {
    reason: 'cancelled' | 'refused' | 'exchange_failed';
    cause?: (typeof REFUSAL_CAUSES)[number];
  };
  signed_out: Record<string, never>;
  encryption_key_registered: Record<string, never>;
  encryption_key_replaced: { entries: 'kept' | 'discarded' };
  encryption_key_replacement_refused: Record<string, never>;
  access_token_generated: { replaced: boolean };
  // `metadata` is what a pull asked for.
  mcp_tool_called: {
    tool: 'ping' | 'push' | 'pull' | 'backup';
    metadata?: boolean;
    // How many entries a push added, and what any of them lacks.
    added?: number;
    lacks?: ('problem' | 'result' | 'date' | 'scale')[];
  };
  // PostHog's LLM analytics reads these names. Never add what a model was given or answered.
  $ai_generation: {
    $ai_trace_id: string;
    $ai_span_name: 'push_draft';
    $ai_model: string;
    $ai_provider: string;
    $ai_latency: number;
    $ai_input_tokens?: number;
    $ai_output_tokens?: number;
    $ai_total_cost_usd?: number;
    $ai_cost_passthrough: true;
    $ai_is_error: boolean;
    $ai_error?: string;
    $ai_http_status?: number;
  };
  mcp_call_refused: { tool: 'push' | 'pull'; reason: RefusalCode };
  backup_exported: { via: 'web' | 'agent'; entries: number };
  backup_restored: { entries: number };
  backup_refused: { action: 'export' | 'restore'; reason: RefusalCode };
  entries_viewed: { entries: number };
  entry_updated: Record<string, never>;
  entry_deleted: Record<string, never>;
  entry_refused: { action: 'view' | 'update' | 'delete'; reason: RefusalCode };
  // Never expected on production.
  test_account_created: Record<string, never>;
  account_deleted: { $set: { account_deleted: true } };
}
