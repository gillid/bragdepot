import { describe, expect, it } from 'vitest';
import { parseEnv } from './env';

describe('parseEnv', () => {
  it.each(['postgres', 'postgresql'])('accepts a %s URL', (protocol) => {
    const url = `${protocol}://user:secret@127.0.0.1:54332/postgres`;

    expect(parseEnv({ DATABASE_URL: url }).DATABASE_URL).toBe(url);
  });

  it.each([undefined, '', 'https://example.com'])('rejects %s', (url) => {
    expect(() => parseEnv({ DATABASE_URL: url })).toThrow();
  });
});
