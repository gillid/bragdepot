import { describe, expect, it } from 'vitest';
import { parseDatabaseEnv } from './database';

describe('parseDatabaseEnv', () => {
  it.each(['postgres', 'postgresql'])('accepts a %s URL', (protocol) => {
    const url = `${protocol}://user:secret@127.0.0.1:54332/postgres`;

    expect(parseDatabaseEnv({ DATABASE_URL: url }).DATABASE_URL).toBe(url);
  });

  it.each([undefined, '', 'https://example.com'])('rejects %s', (url) => {
    expect(() => parseDatabaseEnv({ DATABASE_URL: url })).toThrow();
  });
});
