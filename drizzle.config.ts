import { defineConfig } from 'drizzle-kit';

// Only generates migrations; scripts/migrate.ts applies them.
export default defineConfig({
  dialect: 'postgresql',
  schema: './libs/db/server/schema.ts',
  out: './libs/db/server/migrations',
});
