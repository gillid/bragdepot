import { describe, expect, it } from 'vitest';
import { connectionOptions } from './connection-options';

describe('connectionOptions', () => {
  it('connects without TLS to a local database', () => {
    const options = connectionOptions(
      'postgresql://postgres:postgres@127.0.0.1:54332/postgres'
    );

    expect(options.ssl).toBe(false);
  });

  it('verifies a hosted database against the Supabase CA', () => {
    const options = connectionOptions(
      'postgresql://user:secret@aws-0-eu-central-1.pooler.supabase.com:6543/postgres?sslmode=require&ssl=0'
    );

    expect(options.ssl).toMatchObject({
      ca: expect.stringContaining('BEGIN CERTIFICATE'),
    });
    expect(options.connectionString).not.toContain('ssl');
  });
});
