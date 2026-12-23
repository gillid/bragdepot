import { attachDatabasePool } from '@vercel/functions';
import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import { useEnv } from '../utils/env';
import { connectionOptions } from './connection-options';
import { discardUnfinishedTransactions } from './discard-unfinished-transactions';

const QUERY_TIMEOUT_MS = 10_000;

let database: NodePgDatabase | undefined;

export function useDatabase() {
  if (database) return database;

  const pool = new Pool({
    ...connectionOptions(useEnv().DATABASE_URL),
    query_timeout: QUERY_TIMEOUT_MS,
  });
  // The pool discards a dropped idle client itself; unhandled, the event would crash the instance.
  pool.on('error', () => {});
  discardUnfinishedTransactions(pool);
  // Closes idle connections before Fluid Compute suspends the instance.
  attachDatabasePool(pool);
  database = drizzle(pool);

  return database;
}
