---
description: Data model, database environments, local setup, connection, migrations and access defaults; read before touching the database or its env variables
---

# Database

## Data model

The tables are defined in `libs/db/server/schema.ts`. What the columns do not say:

- **A user row** shares its id with the Supabase Auth account, and deleting that account removes the user's rows from the app's tables.
- **An entry was edited** when `updated_at` is later than `created_at`. Replacing the key leaves it alone, and a restore brings it back from the file.
- **An entry's content is one encrypted payload:** `action`, and optionally `problem`, `result` and `occurred`. Every read fetches and decrypts all entries anyway (see `entry-processing.md`), so no query needs any of them in plaintext. What stays visible is listed in `security-and-privacy.md`.
- **`encryption_key_hash`** checks the encryption key without storing it (see `security-and-privacy.md`).
- **`occurred`** is as precise as what is known: a day, week, month, quarter or year. It is short free text, because a required format would make pushes fail over how a date is written, and pulls are framed by an LLM that reads any of them. An unknown date stays absent and is never filled in from the push date. A period is read from the text as it is needed (`features/entries/shared/occurred.ts`), so nothing derived is stored. It reads English and year-first forms only, and does not guess: relative text, a month without a year and all-numeric dates with the year last give none.
- **No relations between entries.** How work is related depends on the goal of a pull and the material given with it, so it is worked out then.
- **`usage`** has a row for every accepted push and successful pull, export and restore; viewing entries in the web app counts as a pull, and editing or deleting one writes no row. A push writes its row before doing any work, so it counts even if it then fails, except that a rate limit from the model gives the weekly count back. Model, tokens and cost are filled only where an LLM ran.
- **`github_accounts`** holds what must outlive an account, keyed by a hash of the GitHub id, for limits and later moderation (see `security-and-privacy.md`). It has no link to `users`: the hash is worked out from Supabase Auth's identity when needed.
- **The weekly push count** is a counter there, since the `usage` rows go with the account. It restarts on the first push of a new week, so there is no reset job.
- **A cost** is priced when written, so a later price change does not rewrite history.
- **`rate_limit_at`** is the single timestamp of a limiter that allows short bursts (GCRA), because agents push unrelated achievements one after another.

## Environments

| Environment | Database                                                     |
| ----------- | ------------------------------------------------------------ |
| Local       | Postgres in Docker, run by the Supabase CLI                  |
| Preview     | Supabase project `bragdepot-preview`, shared by all previews |
| Production  | Supabase project `bragdepot`                                 |

Previews run on Vercel, so they need a hosted database, and unreviewed code and migrations must not reach production. Local work has its own database so that a half-finished migration can be thrown away without breaking previews. The shared preview database means two branches with different migrations can collide; with one maintainer that is accepted.

Both hosted projects are in Frankfurt, the same region the Vercel functions run in. Free Supabase projects pause after a period of inactivity, which fails the preview health check until the project is restored.

## Local setup

Signing in locally needs your own GitHub OAuth app, with `http://127.0.0.1:54331/auth/v1/callback` as its callback URL. Copy `.env.example` to `.env` and put the app's client id and secret there first: the local stack reads them only when it starts, so restart it after changing them. Then, with Docker running, `pnpm db:start` runs Postgres and Supabase Auth, and `pnpm db:migrate` applies the migrations. `pnpm db:reset` starts over from an empty database. The port differs from the Supabase default so that another project's local stack can run at the same time.

Auth settings of the hosted projects are set by hand in each dashboard, since `supabase/config.toml` applies to the local stack only. Both enable GitHub, disable the email provider (which is on by default) and allow their own `/api/auth/callback` as a redirect URL. Both also enable IP address forwarding (Authentication > Rate Limits), and their secret key is set in Vercel as `SUPABASE_SECRET_KEY`. Without the key, accounts cannot be deleted and rate limits are shared by all users.

Pushes also need `ACCOUNT_HASH_SECRET`, at least 32 random characters and a different value locally, on preview and on production (see `security-and-privacy.md`). A build passes without it and every push then fails, so set it before deploying. Changing it starts every weekly count over.

## Connection

`DATABASE_URL` is the only setting. Hosted environments use Supabase's transaction pooler, which suits short-lived function instances, over TLS verified against the Supabase root certificate kept in the repository.

## Migrations

Drizzle owns the schema: there are no `supabase/migrations`, and schema changes are never made by hand on a hosted database. Generate with `pnpm db:generate`. Vercel builds apply pending migrations after a successful `nuxt build` (`vercel-build`), so code and schema ship together and a build error leaves the schema alone. That is still before the new deployment serves traffic, so a migration must stay compatible with the code that is still live.

## Access defaults

The app reaches the database only through Drizzle in Nitro, so the Supabase Data API is off in the hosted projects. In case it is ever turned on, the first migration stops new objects from being granted to its roles and enables row-level security on new tables. Postgres still lets every role execute a new function, so a migration that adds one revokes that explicitly. Authorization itself is described in `system-design.md`.

## Agent access

Agents reach hosted databases through the Supabase MCP server, which each developer sets up personally. Point it at `bragdepot-preview`; whatever a query returns reaches the model provider, so production is off limits unless the maintainer asks (see `security-and-privacy.md`).
