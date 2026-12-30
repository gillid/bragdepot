import { z } from 'zod';

// Separate from the database settings, so that the database keeps working without auth configured.
const authEnvSchema = z.object({
  SUPABASE_URL: z.url({ protocol: /^https?$/ }),
  SUPABASE_PUBLISHABLE_KEY: z.string().min(1),
  SUPABASE_SECRET_KEY: z.string().optional(),
});

// Required only to delete accounts and for test accounts, so that sign-in works without it.
const authAdminEnvSchema = authEnvSchema.extend({
  SUPABASE_SECRET_KEY: z.string().min(1),
});

export function useAuthEnv() {
  return authEnvSchema.parse(process.env);
}

export function useAuthAdminEnv() {
  return authAdminEnvSchema.parse(process.env);
}
