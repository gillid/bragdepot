import { defineConfig } from 'drizzle-kit';

// Only generates migrations; scripts/migrate.ts applies them.
export default defineConfig({
  dialect: 'postgresql',
  schema: './server/db/schema.ts',
  out: './server/db/migrations',
});
