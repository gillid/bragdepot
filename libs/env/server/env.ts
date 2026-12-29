import { z } from 'zod';

const databaseEnvSchema = z.object({
  DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
});

// Separate, so that the database keeps working where auth is not configured.
const authEnvSchema = z.object({
  SUPABASE_URL: z.url({ protocol: /^https?$/ }),
  SUPABASE_PUBLISHABLE_KEY: z.string().min(1),
  SUPABASE_SECRET_KEY: z.string().optional(),
});

// Required only to delete accounts and for test accounts, so that sign-in works without it.
const authAdminEnvSchema = authEnvSchema.extend({
  SUPABASE_SECRET_KEY: z.string().min(1),
});

// A key too short to resist guessing counts as none, so the routes stay hidden.
const testAccountEnvSchema = z.object({
  E2E_KEY: z.string().min(32).optional().catch(undefined),
  VERCEL_ENV: z.string().optional(),
});

export function parseDatabaseEnv(source: Record<string, string | undefined>) {
  return databaseEnvSchema.parse(source);
}

export function useDatabaseEnv() {
  return parseDatabaseEnv(process.env);
}

export function useAuthEnv() {
  return authEnvSchema.parse(process.env);
}

export function useAuthAdminEnv() {
  return authAdminEnvSchema.parse(process.env);
}

export function useTestAccountEnv() {
  return testAccountEnvSchema.parse(process.env);
}
