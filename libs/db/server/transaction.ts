import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import type { Pool } from 'pg';

export type Transaction = Parameters<
  Parameters<NodePgDatabase['transaction']>[0]
>[0];

// Drizzle never returns a pool's connection when `begin` fails, so it is checked out here.
export async function runTransaction<T>(
  pool: Pool,
  run: (tx: Transaction) => Promise<T>
) {
  const client = await pool.connect();
  // The pool stops listening while a client is out, and an unheard error crashes the instance.
  const ignore = () => {};
  client.on('error', ignore);
  try {
    const result = await drizzle(client).transaction(run);
    client.release();
    client.off('error', ignore);

    return result;
  } catch (error) {
    client.release(true);
    throw error;
  }
}
