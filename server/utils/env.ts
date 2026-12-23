import { z } from 'zod';

const envSchema = z.object({
  DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
});

export function parseEnv(source: Record<string, string | undefined>) {
  return envSchema.parse(source);
}

export function useEnv() {
  return parseEnv(process.env);
}
