---
description: Testing strategy, Vitest unit tests versus Playwright e2e, conventions and how to run against a deployment
---

# Testing

## Layers

- **Vitest** (`pnpm test`): pure logic and services, co-located as `*.test.ts` next to the module (crypto, authorization helpers, parsing, business rules). Components and thin route handlers are not unit tested.
- **Playwright** (`pnpm test:e2e`, specs in `e2e/`): a small, high-value set of golden-path journeys (sign-in, key onboarding, an MCP push, viewing entries, export). It is the slow layer; keep it small.

## Conventions

- Verify behavior through public interfaces, not implementation details.
- Expected values come from an independent source (a literal, a worked example, the spec), never recomputed the way the code does.
- E2E locators: prefer `getByRole` / `getByLabel`; they double as an accessibility check.
- E2E data: use a disposable database, never a shared one.

## Running against a deployment

Set `BASE_URL` to target an existing deployment instead of a local dev server:

```bash
BASE_URL=https://example.vercel.app pnpm test:e2e
```

If the target uses Vercel Deployment Protection, the suite needs a bypass secret (to be wired when previews exist).
