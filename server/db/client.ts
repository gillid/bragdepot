import { attachDatabasePool } from '@vercel/functions';
import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import { parseEnv } from '../utils/env';
import { connectionOptions } from './connection-options';

let database: NodePgDatabase | undefined;

export function useDatabase() {
  if (database) return database;

  const pool = new Pool(connectionOptions(parseEnv(process.env).DATABASE_URL));
  // Closes idle connections before Fluid Compute suspends the instance.
  attachDatabasePool(pool);
  database = drizzle(pool);

  return database;
}
