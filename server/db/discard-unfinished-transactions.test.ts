import { Client, Pool } from 'pg';
import { describe, expect, it, vi } from 'vitest';
import { discardUnfinishedTransactions } from './discard-unfinished-transactions';

function release(status: 'I' | 'T' | 'E') {
  const pool = new Pool();
  const client = new Client();
  vi.spyOn(client, 'getTransactionStatus').mockReturnValue(status);
  const end = vi.spyOn(client, 'end').mockResolvedValue();
  discardUnfinishedTransactions(pool);

  pool.emit('release', new Error('timed out'), client);

  return end;
}

describe('discardUnfinishedTransactions', () => {
  it.each(['T', 'E'] as const)(
    'closes a client released in state %s',
    (status) => {
      expect(release(status)).toHaveBeenCalled();
    }
  );

  it('keeps an idle client', () => {
    expect(release('I')).not.toHaveBeenCalled();
  });
});
