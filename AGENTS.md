# AGENTS.md

> Keep this file concise: essential rules and pointers only. Detailed guidance belongs in `docs/`.

## What this is

BragDepot is remote, encrypted storage for brag entries (work achievements): developers push entries from their agent over MCP and pull them raw, or framed as reviews, CVs and other tailored write-ups. Public repository, AGPL-3.0. Product: `docs/product.md`. Stack and target architecture: `docs/system-design.md`. Not every piece is installed yet; add dependencies when the code that needs them lands.

## Commands

**Always use `pnpm`, never `npm` or `yarn`.**

```bash
pnpm dev               # dev server (localhost:3000)
pnpm build             # production build
pnpm typecheck         # nuxt typecheck
pnpm lint              # ESLint, zero warnings allowed
pnpm lint --fix        # ESLint + auto-fix
pnpm format            # Prettier check
pnpm format:write      # Prettier fix
pnpm test              # Vitest unit tests
pnpm test:e2e          # Playwright (starts dev server unless BASE_URL is set)
pnpm evals             # score the model on made-up cases, costs money (docs/evals.md)
pnpm db:start          # local database and auth (needs Docker); db:stop, db:reset
pnpm db:generate       # generate a migration from the schema
pnpm db:migrate        # apply migrations
pnpm docs:index        # print the docs index (path + description)
```

Before reporting work as done: `pnpm lint --fix && pnpm format:write && pnpm typecheck && pnpm test`. The lefthook pre-commit hook and CI run overlapping checks; CI also runs e2e, against the Vercel preview.

## Documentation

Docs live in `docs/*.md`, each with a frontmatter `description` (run `pnpm docs:index` to list them). Each fact lives in exactly one doc: link to it instead of restating it. Record the goal and the "why", not a step-by-step cookbook. Update docs in the same change that alters the design, and keep descriptions current. Read `docs/dependencies.md` before bumping any dependency, `docs/tone-and-voice.md` before writing user-facing text or MCP responses, `docs/design-system.md` before building or styling UI, `docs/database.md` before touching the database, and `docs/observability.md` before touching analytics, error tracking or feature flags.

## Working with the maintainer

- Ask when a requirement is unclear; flag risky or suboptimal approaches before acting.
- Never commit directly to `main` (the pre-commit hook blocks it). Commit only when explicitly asked, in small logical commits with conventional subjects.

## Non-negotiable rules

1. **Brag content and encryption keys stay private.** Never log them, report them, send them to analytics or to any third party (the AI Gateway and LLM provider processing a push or framed pull are the one exception). See `docs/security-and-privacy.md`.
2. **Authorization lives in Nitro.** Scope every query by the authenticated user id, never one taken from request input. See `docs/system-design.md`.
3. **Validate all input with Zod** at system boundaries: server routes, MCP tool arguments, env.
4. **No direct `process.env` in app and server code** (tooling configs such as `playwright.config.ts` are exempt). All configuration is read and validated in one typed module, `libs/env/server/`.
5. **Analytics are whitelisted and opt-in, and every new user action has an event.** See `docs/observability.md`.
6. **Migrations are append-only.** Never edit an applied Drizzle migration; schema changes ship with a generated migration.
7. **Avoid `as` type assertions** in production code. Prefer narrowing, type guards, `satisfies` or fixing the types.
8. **No import cycles, no `console.*`** in app code (both are lint errors).

## PR review

Automated review rules live in `REVIEW.md`.
