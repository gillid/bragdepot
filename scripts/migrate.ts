import { existsSync } from 'node:fs';
import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { Pool } from 'pg';
import { connectionOptions } from '../libs/db/server/connection-options';
import { useDatabaseEnv } from '../libs/env/server/database';

if (existsSync('.env')) process.loadEnvFile('.env');

const options = connectionOptions(useDatabaseEnv().DATABASE_URL);
// Guards db:reset, which resets the local database whatever DATABASE_URL points at.
if (process.argv.includes('--local') && options.ssl) {
  throw new Error('DATABASE_URL does not point at the local database');
}

const pool = new Pool(options);

try {
  // Drizzle takes no lock. A transaction-scoped one also holds through the transaction pooler.
  const lock = await pool.connect();
  try {
    await lock.query('begin');
    await lock.query(
      "select pg_advisory_xact_lock(hashtext('bragdepot:migrate'))"
    );
    await migrate(drizzle(pool), {
      migrationsFolder: 'libs/db/server/migrations',
    });
    await lock.query('commit');
  } finally {
    lock.release();
  }
} finally {
  await pool.end();
}
