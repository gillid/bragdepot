---
description: Testing strategy, Vitest unit tests versus Playwright e2e, conventions, UI and accessibility checks, and how to run against a deployment
---

# Testing

## Layers

- **Vitest** (`pnpm test`): pure logic and services, co-located as `*.test.ts` next to the module (crypto, authorization helpers, parsing, business rules). Components and thin route handlers are not unit tested.
- **Playwright** (`pnpm test:e2e`, specs in `e2e/`): a small, high-value set of golden-path journeys (sign-in, connecting an agent, an MCP push, viewing entries, export). It is the slow layer; keep it small.

How well the model does its work is not a test: see `evals.md`.

## Conventions

- Verify behavior through public interfaces, not implementation details.
- A test is a unit test of our own logic or an e2e test against a running instance. No fakes that rebuild a library's call chain, such as Drizzle's query builder: if something cannot be tested without one, change the design or cover it e2e.
- Expected values come from an independent source (a literal, a worked example, the spec), never recomputed the way the code does.
- E2E locators: prefer `getByRole` / `getByLabel`; they double as an accessibility check.
- E2E data: tests that write use a disposable database, or on the shared preview database (see `database.md`) touch only test accounts.
- E2E files are named by feature, so signed-in and logged-out cases of one feature sit together. Signed-in tests are tagged `@auth`.

## UI

- **Sign-in:** e2e stops where the browser leaves for GitHub, which cannot be automated reliably. Check a full sign-in by hand when the flow changes. Signed-in tests use a test account instead, see below.
- **Accessibility:** scan each main page with axe (`@axe-core/playwright`) inside the e2e specs. `design-system.md` promises AA contrast, visible focus and status that never relies on color alone; the scan is what keeps those promises. Add the dependency with the first real page.
- **Assert state through roles and attributes** (disabled, busy, invalid), never through classes or colors, so tests survive restyling.
- **No visual snapshot tests for now.** Fonts and rendering differ between local machines and CI, so screenshot diffs would be flaky. Revisit once the UI has settled.

## MCP

Tools are tested e2e over `/mcp` with no browser and no cookies: `e2e/mcp-client.ts` creates a test account that comes with its credentials. The specs run like the others, against the local dev server or a preview.

## Test accounts

Signed-in tests get a temporary account from `/api/e2e/users`. The test picks a random tag: `POST` creates an account carrying it, and `DELETE` removes the accounts of that tag after the test. For a browser test, `POST` also signs the browser in through the app's own Auth client. With `mcp: true` it signs nobody in and returns what an MCP client needs. The server, not the test, enforces the limits, so CI holds no key that reaches a real account:

- Both calls answer 404 unless `E2E_KEY` is configured and sent in the `x-e2e-key` header, and always on production.
- Test accounts carry a mark in `app_metadata`, which users cannot edit. Only marked accounts are ever deleted, whatever tag is sent.
- `POST` also removes marked accounts older than an hour, which a run that died left behind.
- Creating an account is an event (see `observability.md`), which is not expected on production.
- Supabase limits sign-ins, and one suite run on a preview is close to the limit. Add a check to a test that already signs in and does the action, rather than a new signed-in test.

Secrets and session cookies never go through Playwright's `request` API, whose headers end up in the reports and logs that CI publishes. Browser tests send them from the page, and everything else with Node's `fetch`.

Without `E2E_KEY` the signed-in tests are skipped locally and fail in CI. They also need `SUPABASE_SECRET_KEY` on the server.

## Running against a deployment

A dev server that Playwright starts gets `AI_STAND_IN`. One that is already running, or a deployment, needs it set, else the specs meet a real model.

Set `BASE_URL` to target an existing deployment instead of a local dev server:

```bash
BASE_URL=https://example.vercel.app pnpm test:e2e
```

Against production, leave the signed-in tests out with `--grep-invert @auth`. Against a preview, set `E2E_KEY` to the value configured there.

If the target uses Vercel Deployment Protection, also set `VERCEL_AUTOMATION_BYPASS_SECRET` (the project's Protection Bypass for Automation secret).

CI runs the suite only against the Vercel preview of each pull request, so it tests the build that would ship rather than the dev server. The workflow is triggered by Vercel's `repository_dispatch` events, so it runs from `main` and a change to it takes effect only after merging. It skips commits that are not the head of a branch in this repository, so fork code never receives the secret. The `E2E_KEY` repository secret has to match the key configured on preview.
