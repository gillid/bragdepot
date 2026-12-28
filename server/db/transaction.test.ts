import { Client, Pool } from 'pg';
import { describe, expect, it, vi } from 'vitest';
import { runTransaction } from './transaction';

function connect(query: () => Promise<unknown>) {
  const pool = new Pool();
  const release = vi.fn();
  const client = Object.assign(new Client(), { release });
  vi.spyOn(client, 'query').mockImplementation(query as never);
  vi.spyOn(pool, 'connect').mockImplementation((() =>
    Promise.resolve(client)) as never);

  return { pool, client, release };
}

describe('runTransaction', () => {
  it('returns the connection to the pool', async () => {
    const { pool, release } = connect(() => Promise.resolve({ rows: [] }));

    expect(await runTransaction(pool, () => Promise.resolve('done'))).toBe(
      'done'
    );
    expect(release).toHaveBeenCalledExactlyOnceWith();
  });

  it('survives the connection dropping while it is checked out', async () => {
    const { pool, client } = connect(() => Promise.resolve({ rows: [] }));

    await runTransaction(pool, () => {
      client.emit('error', new Error('dropped'));
      return Promise.resolve();
    });

    expect(client.listenerCount('error')).toBe(0);
  });

  it('closes the connection when the transaction cannot begin', async () => {
    const { pool, release } = connect(() =>
      Promise.reject(new Error('timed out'))
    );

    await expect(
      runTransaction(pool, () => Promise.resolve('done'))
    ).rejects.toThrow();
    expect(release).toHaveBeenCalledExactlyOnceWith(true);
  });
});
