import type { BeforeSendFn, PostHogConfig } from 'posthog-js';
import { scrubProperties } from '#shared/analytics/scrub';

export function clientOptions(
  environment: string,
  hostname: string,
  visitorId?: string
): Partial<PostHogConfig> {
  const scrub: BeforeSendFn = (event) =>
    event && {
      ...event,
      properties: { ...scrubProperties(event.properties), environment },
      $set: event.$set && scrubProperties(event.$set),
      $set_once: event.$set_once && scrubProperties(event.$set_once),
    };

  return {
    defaults: '2026-08-30',
    before_send: scrub,
    // The server's id wins over a stored one, so both sides report the same visitor.
    bootstrap: visitorId
      ? { distinctID: visitorId, isIdentifiedID: false }
      : {},
    // Keeps one id across visits, anonymous and logged in.
    persistence: 'localStorage+cookie',
    // Keeps flag requests plain JSON, which the proxy scrubs.
    disable_compression: true,
    cross_subdomain_cookie: false,
    // Adds the visitor and session ids to our own API calls.
    tracing_headers: [hostname],
    person_profiles: 'identified_only',
    capture_pageview: 'history_change',
    capture_pageleave: true,
    capture_performance: {
      web_vitals: true,
      web_vitals_attribution: false,
      network_timing: false,
    },
    capture_exceptions: true,
    // Pages will show decrypted brag content: nothing may read the DOM.
    autocapture: false,
    rageclick: false,
    capture_heatmaps: false,
    capture_dead_clicks: false,
    disable_session_recording: true,
    disable_surveys: true,
    disable_external_dependency_loading: true,
    disable_capture_url_hashes: true,
  };
}
