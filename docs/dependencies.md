---
description: Why some dependencies are pinned or constrained; read before bumping versions
---

# Dependency constraints

## TypeScript stays on `~6.0`

TypeScript 7 is the native port and no longer exposes the JS compiler API that typescript-eslint (used by `@nuxt/eslint`) is built on, so ESLint crashes at startup. Do not bump `typescript` past `6.0.x` until typescript-eslint ships support ([typescript-eslint#10940](https://github.com/typescript-eslint/typescript-eslint/issues/10940)). Re-check this when upgrading.

## `@types/node` follows the Node runtime

Match the major in `.node-version`, not the latest release.

## Lint import plugin and parsers follow `@nuxt/eslint`

`eslint-plugin-import-x`, `@typescript-eslint/parser` and `vue-eslint-parser` are direct dependencies only so that `eslint.config.ts` can point the import rules at them. Keep each on the version `@nuxt/eslint` brings, or lint runs two copies.

## pnpm build scripts

Only packages listed in `pnpm.onlyBuiltDependencies` in `package.json` may run install scripts. Add to that list deliberately.

## `@vercel/functions` stays on `^3`

Nitro's storage layer (`unstorage`) declares a peer range that excludes 4.

## Supabase CLI is a dev dependency

So everyone runs the same major: v3 changed which database commands target by default.

## `@supabase/auth-js` is patched

`onAuthStateChange`, which `@supabase/ssr` calls for every client, starts a task with no error handling. A forged session cookie makes it reject, and Vercel ends the function instance on an unhandled rejection. `patches/` adds the handling. The patch is tied to the exact version, so upgrading `@supabase/supabase-js` makes pnpm stop on it: check whether the new release handles the error, and drop or redo the patch. The forged-cookie test in `features/accounts/server/session.test.ts` fails without a fix.
