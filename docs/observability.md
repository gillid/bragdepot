---
description: PostHog usage policy, whitelisted server events, opt-in via env, no session replay, feature flags
---

# Observability (PostHog)

PostHog will be used for product analytics, feature flags and remote config.

## Rules

- **Opt-in via env.** Without the PostHog env vars, the integration is inert (local development and forks).
- **Server events only, from a typed catalog.** Each event and its allowed properties are declared in code; a capture call outside the catalog does not compile. Properties are ids, counts, durations, sizes, plan names or flag values, never content.
- **No session replay.** No autocapture, no raw prompts or completions.
- **No content or personal data in events.** See the data-flow rules in `security-and-privacy.md`.
- **Feature flags and payloads.** They are read server-side. Every flag must fail safe: if PostHog is unreachable, the flag resolves to its default (`false`).

## Open details

Identity (which distinct id, if any) and the event catalog itself.
