---
description: Target architecture, stack, folder layout, layer boundaries and authorization model for BragDepot
---

# System design

> Status: target design. Parts are not implemented yet; update this doc as they land.

## Stack

| Concern           | Choice                                                   |
| ----------------- | -------------------------------------------------------- |
| App and API       | Vue, Nuxt 4 (Nitro), Nuxt UI                             |
| Hosting           | Vercel, Fluid Compute                                    |
| Database and auth | Supabase Postgres, Supabase Auth (GitHub OAuth)          |
| ORM               | Drizzle                                                  |
| Interface for AI  | MCP over Streamable HTTP                                 |
| LLM               | Vercel AI SDK with Gemini; provider wiring decided later |
| Observability     | PostHog, see `observability.md`                          |
| Tests             | Vitest (unit), Playwright (golden-path e2e)              |

## Folder layout (Nuxt 4)

```
app/        Nuxt entry points (pages, layouts, middleware, plugins) and app-wide UI
server/     Nitro entry points only
  api/      HTTP routes
  mcp/      MCP endpoint and tool definitions
  routes/   mounts the MCP endpoint at /mcp, since Nitro only routes api/ and routes/
  middleware/, plugins/
features/   business logic, one folder per feature
  accounts/, access-tokens/, encryption-keys/, entries/, limits/, test-accounts/
libs/       code with no business rules
  encryption/, analytics/, http/, db/, supabase-auth/, env/
e2e/        Playwright specs
docs/       design docs
scripts/    repo tooling
```

A feature or lib splits into `client/`, `server/` and `shared/`, each only when needed, with nothing outside them. `shared/` is for code that both sides use.

## Layer rules

The goal is that code is found next to what it serves, and that a rule lives in one place.

- **Direction:** entry points, then features, then libs. Entry points call a lib directly only where no business rule is involved, such as the health check or the analytics proxy.
- **Entry points are thin:** authenticate, validate with Zod, call a feature, shape the response. No business logic, no direct database access.
- **A lib knows formats and tables, not rules.** `db` knows the schema and `encryption` the key and payload format. Limits, ownership and what happens when are features.
- **A feature owns its queries** and takes the authenticated user explicitly.
- **One consumer: keep it next to that consumer,** and move it up when a second one appears. A component one page uses is part of that page, in its `components/`, with its layout and wording; the logic behind it stays in the feature.
- **Imports:** `#features/...` and `#libs/...` across units, relative inside one. Vue and Nuxt functions are auto-imported, while our own code in `features/` and `libs/` is imported explicitly, so that every dependency is visible to lint.
- **No cycles.** A feature may use other features and a lib other libs, as long as nothing depends back on what uses it. What fits no feature without closing a cycle becomes a new, narrower feature that uses both.
- Lint enforces these directions and `scripts/unit-graph.test.ts` the absence of cycles between features or libs. Neither can see auto-imports, so nothing with a boundary goes into an auto-imported folder.
- **Nitro loads every non-test file** under `server/api`, `routes`, `middleware` and `plugins`, so helpers never go there.
- **Nuxt makes a route of every `.vue` file** under `app/pages`, except in a `components/` folder, which holds the parts of one page (`pages.pattern` in `nuxt.config.ts`).

## Refusals

A request refused by a business rule throws a `Refusal` (`libs/http`): a code, a message the caller may see and an HTTP status. A route answers it as it is, and the web client reads the code instead of guessing from the status; the MCP tools turn it into a text result. Each feature declares its own codes. A missing session and malformed input stay plain HTTP errors.

## Web login

GitHub is the only way to sign in, and the first sign-in creates the account. Email and password would bring an email sender, confirmation and reset flows and passwords to protect, which is not worth it for an audience of developers. Other providers can be added later.

The whole flow runs in Nitro (`server/api/auth/`), and no Supabase client runs in the browser. The session therefore lives in `HttpOnly` cookies, out of reach of page scripts, which matters in an app that handles encryption keys there. Server middleware verifies the session on each request, and responses to signed-in users are not cacheable.

The first successful sign-in creates the account's row in the app database, which is how a sign-up is told from a returning sign-in. A failed write does not block sign-in; the next one tries again, so code that needs the row must not assume it exists.

Auth calls come from the server, so with a secret key configured each one carries the visitor's IP, and Supabase's per-IP rate limits apply to each visitor instead of to all users together. The IP is taken from `x-forwarded-for`, which Vercel sets itself; a host that passes the client's header through would let callers choose it.

One limit is accepted for now:

- While Supabase Auth is unreachable, a visitor whose access token has expired waits about 25 seconds, the library's own retry window, and then appears logged out. Cutting it short would take hand-built handling around the library.

A route that needs a user answers 401 when there is no session and 503 when the session could not be checked. The client calls the app's API through one helper, which answers any 401 by sending the user to log in: the server refreshes sessions itself, so there is nothing for the client to retry.

## MCP access

The endpoint is `/mcp`, the same for everyone, and the access token alone says who is calling (see `security-and-privacy.md`). Session cookies are not read there. The one route outside it that takes the token is the backup download, `GET /api/backup`, so that a file can be saved straight to disk; restoring needs the web session. It is stateless: each request is authenticated and served by its own server instance, so nothing of one user stays on a reused function instance, and no stream is held open. A request from a web page of another host is refused, as the MCP specification asks; the token, which such a page does not have, is what protects the data.

Replacing a token is an ordinary request. A page that showed no token cannot replace one made since, and a page loaded for one account cannot act on another. If the response is lost after the new token is saved, the old one is already dead and the new one was never shown: the user rotates again. That is accepted, since the case is rare and handling it would cost far more code than it saves clicks.

Replacing the encryption key is one transaction that holds the user's row, so it happens whole or not at all. A push checks the key again under that row's lock when it saves, so that one that a replacement overtakes saves nothing instead of leaving an entry only the old key opens. The new key goes to `/api/encryption-key` in the request body, with the same check of the account the page shows. A lost answer must not leave entries that no kept key opens, so the browser keeps a new key for the life of the tab from before sending it until that endpoint says it is the one in use. Until then it stays out of the setup prompt, so that no agent drops a key that still works. The page then asks `/api/encryption-key`, with that key in the header, whether it is the one in use. If it is not, or there is no answer, the next attempt sends the same key, and the server accepts a repeat of what it already did without doing it again: a repeated deletion would take the entries saved since.

Only the header carries the token, so clients that accept just a URL, or that expect OAuth, cannot connect. That is accepted for now.

Several tabs across account changes are not a supported flow: the server's account checks are what protect the data. Logout, account deletion, key replacement and backup restore call `syncOtherTabs`, and every other tab of the same browser reloads, with no checks. Which actions are worth that is decided where they are written. An ended session does not, as nobody chose it and the reload could cost an uncopied key. Nor does signing in, which ends in a server redirect: a tab whose session ended can keep showing that account after another signs in, until it reloads. The server refuses its writes meanwhile. A reload discards whatever it was doing, including a new token or key not yet copied. It is accepted: it takes doing one of those in one tab while leaving that unfinished in another.

## Account deletion

Users delete their own account on the account page, and it takes effect at once: the server removes the Supabase Auth account with the secret key, and the database cascades to everything the user owns. Only the record that limits are kept under stays (see `security-and-privacy.md`). There is no grace period or request queue, so there is nothing for the operator to process. The page also sends the id of the account it shows, and the server refuses if the session belongs to another one, as happens after switching accounts in a second tab. An access token already issued elsewhere stays valid until it expires, so code that writes for a user relies on the foreign keys to refuse a deleted account.

## Authorization

Drizzle connects to Postgres with a privileged role, so Supabase row-level policies are not what protects data. Authorization is enforced in Nitro:

- Authentication resolves to one `userId` (from the Supabase session or an MCP token).
- Features receive that `userId` and scope every query by it. Request input never supplies it.
- RLS is enabled on tables as defense in depth (see `database.md`); it does not replace the rule above.
