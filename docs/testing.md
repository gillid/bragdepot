---
description: Testing strategy, Vitest unit tests versus Playwright e2e, conventions, UI and accessibility checks, and how to run against a deployment
---

# Testing

## Layers

- **Vitest** (`pnpm test`): pure logic and services, co-located as `*.test.ts` next to the module (crypto, authorization helpers, parsing, business rules). Components and thin route handlers are not unit tested.
- **Playwright** (`pnpm test:e2e`, specs in `e2e/`): a small, high-value set of golden-path journeys (sign-in, key onboarding, an MCP push, viewing entries, export). It is the slow layer; keep it small.

## Conventions

- Verify behavior through public interfaces, not implementation details.
- Expected values come from an independent source (a literal, a worked example, the spec), never recomputed the way the code does.
- E2E locators: prefer `getByRole` / `getByLabel`; they double as an accessibility check.
- E2E data: tests that write use a disposable database, never a shared one. Read-only checks may use the shared preview database (see `database.md`).

## UI

- **Sign-in:** e2e stops where the browser leaves for GitHub, which cannot be automated reliably. Check a full sign-in by hand when the flow changes. Without a signed-in test session, the account pages, the account menu and log out have neither e2e coverage nor an axe scan; add one before those pages get real content. The account page already has content, so check it by hand when it changes until that session exists.
- **Accessibility:** scan each main page with axe (`@axe-core/playwright`) inside the e2e specs. `design-system.md` promises AA contrast, visible focus and status that never relies on color alone; the scan is what keeps those promises. Add the dependency with the first real page.
- **Assert state through roles and attributes** (disabled, busy, invalid), never through classes or colors, so tests survive restyling.
- **No visual snapshot tests for now.** Fonts and rendering differ between local machines and CI, so screenshot diffs would be flaky. Revisit once the UI has settled.

## Running against a deployment

Set `BASE_URL` to target an existing deployment instead of a local dev server:

```bash
BASE_URL=https://example.vercel.app pnpm test:e2e
```

If the target uses Vercel Deployment Protection, also set `VERCEL_AUTOMATION_BYPASS_SECRET` (the project's Protection Bypass for Automation secret).

CI runs the suite only against the Vercel preview of each pull request, so it tests the build that would ship rather than the dev server. The workflow is triggered by Vercel's `repository_dispatch` events, so it runs from `main` and a change to it takes effect only after merging. It skips commits that are not the head of a branch in this repository, so fork code never receives the secret.

The key for signed-in tests is kept only in Vercel, as a preview Config variable named `E2E_KEY`: a Secret cannot be read back. A Vercel OIDC policy lets workflows on `main` of this repository read the project's non-production variables, so GitHub stores no key and no Vercel token, only the `VERCEL_ORG_ID` and `VERCEL_PROJECT_ID` repository variables.
