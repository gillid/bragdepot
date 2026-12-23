import { existsSync } from 'node:fs';
import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { Pool } from 'pg';
import { connectionOptions } from '../server/db/connection-options';
import { parseEnv } from '../server/utils/env';

if (existsSync('.env')) process.loadEnvFile('.env');

const pool = new Pool(connectionOptions(parseEnv(process.env).DATABASE_URL));

try {
  await migrate(drizzle(pool), { migrationsFolder: 'server/db/migrations' });
} finally {
  await pool.end();
}
