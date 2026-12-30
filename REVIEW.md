# REVIEW.md

> Review rules for automated PR review. Flag violations as blocking unless noted.

## Rules from AGENTS.md

Every "Non-negotiable rule" in `AGENTS.md` is a blocking review rule, together with the detail in the docs it points to. Also flag `npm`/`yarn` usage and non-pnpm lockfiles.

## Review-only checks

- **Encryption changes need human review.** Flag any change under `libs/encryption`, `features/encryption-keys` or `features/entries` (nonce handling, keys, AAD, algorithm) and any plaintext write of a field that is documented as encrypted.
- **Pages that handle the key need the same review.** Flag any change to a page or page component under `app/pages/` that takes or sends the encryption key.
- **Tests.** New or changed pure logic and golden-path flows need coverage as described in `docs/testing.md`.
- **Analytics.** Flag a new or changed user action that sends no event and gives no reason, as described in `docs/observability.md`.
- **Dependencies.** Flag version changes that violate `docs/dependencies.md`.
- **Database changes.** Check schema and migration changes against `docs/database.md`, including its access defaults (a new function revokes public execute) and compatibility with the code still live.

## General code quality (non-blocking unless severe)

- No unrequested abstractions or speculative generality.
- Validate only at system boundaries; no defensive handling for conditions that cannot occur.
- Comments explain a non-obvious "why", not what the code does.

## Out of scope

- Formatting and lint issues that the auto-fix commands resolve.
- Documentation nitpicks unless a doc contradicts a rule above.
- Multiple tabs are not supported beyond the server refusing writes for another account and other tabs reloading after an action that asks for it. Don't report other stale-tab states, or what such a reload discards.
