import { z } from 'zod';

const envSchema = z.object({
  DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
});

// Separate, so that the database keeps working where auth is not configured.
const authEnvSchema = z.object({
  SUPABASE_URL: z.url({ protocol: /^https?$/ }),
  SUPABASE_PUBLISHABLE_KEY: z.string().min(1),
});

export function parseEnv(source: Record<string, string | undefined>) {
  return envSchema.parse(source);
}

export function useEnv() {
  return parseEnv(process.env);
}

export function parseAuthEnv(source: Record<string, string | undefined>) {
  return authEnvSchema.parse(source);
}

export function useAuthEnv() {
  return parseAuthEnv(process.env);
}
