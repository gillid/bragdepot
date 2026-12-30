import { z } from 'zod';

const accountHashEnvSchema = z.object({
  ACCOUNT_HASH_SECRET: z.string().min(32),
});

export function useAccountHashEnv() {
  return accountHashEnvSchema.parse(process.env);
}
