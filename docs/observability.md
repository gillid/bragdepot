---
description: PostHog usage policy, whitelisted server events, opt-in via env, no session replay, feature flags
---

# Observability (PostHog)

PostHog is used for product analytics, feature flags and remote config. It is optional: nothing is sent unless it is enabled through env configuration.

## Rules

- **Opt-in via env.** Without the PostHog env vars, the integration is inert (local development, forks, self-hosting).
- **Server events only, from a typed catalog.** Each event and its allowed properties are declared in code; a capture call outside the catalog does not compile. Properties are ids, counts, durations, sizes, plan or feature flags, never content.
- **No session replay**, no autocapture, no raw prompts or completions.
- **No content or personal data in events**, per the data-flow rules in `security-and-privacy.md`.
- **Feature flags and payloads** are read server-side. Every flag must fail safe: if PostHog is unreachable, the flag resolves to its default (`false`).

## Details to define when implemented

Identity (which distinct id, if any), consent handling for any client-side usage, and the event catalog itself.
