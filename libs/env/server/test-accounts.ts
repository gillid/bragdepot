import { z } from 'zod';

// A key too short to resist guessing counts as none, so the routes stay hidden.
const testAccountEnvSchema = z.object({
  E2E_KEY: z.string().min(32).optional().catch(undefined),
  VERCEL_ENV: z.string().optional(),
});

export function useTestAccountEnv() {
  return testAccountEnvSchema.parse(process.env);
}
