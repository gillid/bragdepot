---
description: PostHog analytics, error tracking and feature flags on client and server, what is scrubbed, what stays off, and how it is configured
---

# Observability (PostHog)

PostHog provides product and web analytics, error tracking and feature flags, in the browser and on the server, through `@posthog/nuxt`.

## Rules

- **Opt-in via env.** Without a project token nothing is sent (local development and forks).
- **No content or personal data leaves the app.** See the data-flow rules in `security-and-privacy.md`.
- **Custom events come from a typed catalog** (`shared/analytics/events.ts`), captured only through `useAnalytics()` or `captureServerEvent()`. Properties are ids, counts, durations, sizes, plan names or flag values, never content.
- **Nothing reads the page.** Pages show decrypted content, so autocapture, session replay, heatmaps, dead clicks, surveys and web vitals attribution stay off. Turning one on needs a change to this doc and to `security-and-privacy.md`.
- **No scripts from PostHog.** The SDK parts in use are bundled and external loading is disabled, so no remote code runs next to the key and plaintext.
- **Flags fail safe.** Every flag is listed in `shared/analytics/flags.ts` and reads as `false` when PostHog is unreachable or not yet loaded. Frame a flag as turning something on.

## Scrubbing

`shared/analytics/scrub.ts` runs on every event from both sides. It replaces each error message, because messages can quote the input that failed (the type and stack remain), and it removes query strings, hashes and UUIDs from URLs. Stack frames from the server include the surrounding source lines, which are public.

Feature flag requests from the browser do not pass through it, so the proxy scrubs them.

## Proxy

The browser talks only to `/api/ev`, which forwards to PostHog's EU hosts. That keeps events from being lost to ad blockers and gives one place to control what leaves. It forwards only the paths the SDK uses and only the content type, user agent and client IP, never cookies or authorization. A flag request it cannot read is rejected rather than forwarded. The server SDK talks to PostHog directly.

## Identity

One id follows a visitor across visits, anonymous and logged in, in a first-party cookie and local storage. Logging in calls `identify()` with the user id (never email or name), which joins the earlier anonymous activity to the account; logging out resets it. The browser adds its visitor and session ids to our API calls, so server errors and events join the same person; server code falls back to the cookie. Both are controlled by the client, so they are for analytics only, never authorization.

Cookies are set without asking for consent. A notice with only a close button says so; closing it is remembered in a cookie, so the server knows whether to render it. This is a deliberate choice of the maintainer.

## Delivery

A serverless instance can be frozen once it has responded, so `captureServerEvent` hands delivery to `waitUntil` without stalling or failing the request.

## Configuration

Variables are listed in `.env.example`; the ingestion host (EU cloud) is set in `nuxt.config.ts`. The token is public by design and is read at build time, so changing it needs a new build. `POSTHOG_PERSONAL_API_KEY` is a secret, used only to upload source maps during a build. `posthog.json` names the project for that upload and for the `hog` CLI.

## Tooling

PostHog's CLI runs as `pnpm dlx hog@1.3.4`. The rules here override what its skills suggest, such as autocapture or session replay.

## Open details

The first custom events and flags.
