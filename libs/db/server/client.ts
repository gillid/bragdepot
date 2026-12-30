import { attachDatabasePool } from '@vercel/functions';
import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import { useDatabaseEnv } from '#libs/env/server/database';
import { connectionOptions } from './connection-options';
import { discardUnfinishedTransactions } from './discard-unfinished-transactions';
import { runTransaction } from './transaction';

const QUERY_TIMEOUT_MS = 10_000;

let connections: Pool | undefined;
let database: NodePgDatabase | undefined;

function usePool() {
  if (connections) return connections;

  const pool = new Pool({
    ...connectionOptions(useDatabaseEnv().DATABASE_URL),
    query_timeout: QUERY_TIMEOUT_MS,
  });
  // The pool discards a dropped idle client itself; unhandled, the event would crash the instance.
  pool.on('error', () => {});
  discardUnfinishedTransactions(pool);
  // Closes idle connections before Fluid Compute suspends the instance.
  attachDatabasePool(pool);
  connections = pool;

  return pool;
}

export function useDatabase() {
  database ??= drizzle(usePool());

  return database;
}

// Use this rather than `useDatabase().transaction`.
export function inTransaction<T>(run: Parameters<typeof runTransaction<T>>[1]) {
  return runTransaction(usePool(), run);
}
