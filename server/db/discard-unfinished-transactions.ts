import { Client, type Pool } from 'pg';

// A timed-out transaction cannot send its rollback, yet the pool gets the client back as healthy.
export function discardUnfinishedTransactions(pool: Pool) {
  pool.on('release', (_error, client) => {
    if (client.getTransactionStatus() === 'I') return;
    // Ending it before the pool looks makes the pool drop it.
    if (client instanceof Client) void client.end();
  });
}
