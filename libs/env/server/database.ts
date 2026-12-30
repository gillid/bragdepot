import { z } from 'zod';

const databaseEnvSchema = z.object({
  DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
});

export function parseDatabaseEnv(source: Record<string, string | undefined>) {
  return databaseEnvSchema.parse(source);
}

export function useDatabaseEnv() {
  return parseDatabaseEnv(process.env);
}
