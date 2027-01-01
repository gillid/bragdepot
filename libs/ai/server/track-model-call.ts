import type { H3Event } from 'h3';
import type { AnalyticsEvents } from '#libs/analytics/server/events';
import { track } from '#libs/analytics/server/track';
import type { ModelCall } from './model-call';

interface Context {
  userId: string;
  // Shared by the requests of one operation.
  traceId: string;
  step: AnalyticsEvents['$ai_generation']['$ai_span_name'];
}

// PostHog's own event for a model request, sent without what it was given or answered.
export function trackModelCall(
  event: H3Event,
  call: ModelCall,
  { userId, traceId, step }: Context
) {
  track(
    event,
    '$ai_generation',
    {
      $ai_trace_id: traceId,
      $ai_span_name: step,
      $ai_model: call.model,
      $ai_provider: call.provider ?? 'gateway',
      $ai_latency: call.durationMs / 1000,
      $ai_input_tokens: call.inputTokens,
      $ai_output_tokens: call.outputTokens,
      $ai_total_cost_usd: call.costUsd,
      $ai_cost_passthrough: true,
      $ai_is_error: Boolean(call.errorName),
      $ai_error: call.errorName,
      $ai_http_status: call.httpStatus,
    },
    userId
  );
}
