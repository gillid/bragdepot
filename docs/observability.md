---
description: PostHog analytics, error tracking and feature flags on client and server, what is scrubbed, what stays off, and how it is configured
---

# Observability (PostHog)

PostHog provides product and web analytics, error tracking and feature flags, in the browser and on the server, through `@posthog/nuxt`.

## Rules

- **Opt-in via env.** Without a project token nothing is sent (local development and forks).
- **No content or personal data leaves the app.** See the data-flow rules in `security-and-privacy.md`.
- **Every user action has an event.** A change that adds or alters something a user can do, in the web UI or over MCP, ships with its event or says in the pull request why not.
- **Custom events are declared.** `libs/analytics/server/events.ts` is the catalog of what the server sends and `libs/analytics/client/events.ts` of what the browser does, so that an undeclared event does not compile. Properties are ids, counts, durations, sizes, plan names, flag values or categories fixed in the code, never content.
- **Events are sent by the server** where it handles the action, with `libs/analytics/server/track.ts`: MCP has no browser, and nothing can drop them. What happens only in a page, such as searching or closing a dialog, is sent from there with `libs/analytics/client/track.ts`, through the proxy below. No action is sent from both.
- **Nothing reads the page.** Pages show decrypted content, so autocapture, session replay, heatmaps, dead clicks, surveys and web vitals attribution stay off. Turning one on needs a change to this doc and to `security-and-privacy.md`.
- **No scripts from PostHog.** The SDK parts in use are bundled and external loading is disabled, so no remote code runs next to the key and plaintext.
- **Flags fail safe.** A flag counts as off when PostHog is unreachable or not yet loaded, so frame it as turning something on. In a server-rendered component, read it after mount.

## Model requests

Each request to a model is a `$ai_generation` event, which PostHog's LLM analytics reads: model, provider, tokens, cost, duration and the kind of failure, with one trace id per operation. Prompts and answers are never sent, so PostHog's SDK wrappers, which capture them, are not used.

## Scrubbing

`libs/analytics/shared/scrub.ts` runs on every event from both sides. It replaces each error message, because messages can quote the input that failed, and keeps the type and the stack frames that point at code. It drops page titles and removes query strings, hashes and UUIDs from URLs. Server stack frames include the surrounding source lines, which are public. Server errors are reported for 5xx responses and failures without a status, not for expected 4xx. A refused sign-in (`sign_in_failed`) and a refused push or pull (`mcp_call_refused`) are events with their cause, not error reports, and a session cookie that cannot be read is ignored.

Feature flag requests from the browser do not pass through it, so the proxy scrubs them.

## Proxy

The browser talks only to `/api/ev`, which forwards to PostHog's EU hosts. That keeps events from being lost to ad blockers and gives one place to control what leaves. It forwards only the paths the SDK uses and only the content type, user agent and client IP, never cookies or authorization. The SDK sends uncompressed, and a flag request that is not plain JSON is rejected rather than forwarded. The server SDK talks to PostHog directly.

## Identity

One id follows a visitor across visits, anonymous and logged in. The browser SDK owns it, in local storage and a first-party cookie, and the server reads that cookie, with the session id, for its own events and errors. Logging in calls `identify()` with the user id (never email or name), which joins the earlier anonymous activity to the account; logging out resets it.

Deleting an account keeps its PostHog person and events and sets `account_deleted` on the person, so that it can be left out of insights. Signing up again makes a new account and a new person.

Server events use the signed-in user, then the id in the cookie, and otherwise the fixed id `server`. The cookie is controlled by the client, so it is for analytics only, never authorization. Only signed-in activity creates a person in PostHog.

Cookies are set without asking for consent. A notice with only a close button says so; closing it is remembered in a cookie, so the server knows whether to render it. This is a deliberate choice of the maintainer.

## Delivery

A serverless instance can be frozen once it has responded, so server code sends with the `Immediate` variant of a capture call and hands the promise to `waitUntil`, without stalling or failing the request.

## Configuration

Variables are listed in `.env.example`; the ingestion host (EU cloud) is set in `nuxt.config.ts`. The token is public by design and is read at build time, so changing it needs a new build. `POSTHOG_PERSONAL_API_KEY` is a secret, used only to upload source maps during a build. `posthog.json` names the project for that upload and for the `hog` CLI.

## Tooling

PostHog's CLI runs as `pnpm dlx hog@1.3.4`. The rules here override what its skills suggest, such as autocapture or session replay.

## Open details

The first feature flags.
