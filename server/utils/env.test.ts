import { describe, expect, it } from 'vitest';
import { parseAuthEnv, parseEnv } from './env';

describe('parseEnv', () => {
  it.each(['postgres', 'postgresql'])('accepts a %s URL', (protocol) => {
    const url = `${protocol}://user:secret@127.0.0.1:54332/postgres`;

    expect(parseEnv({ DATABASE_URL: url }).DATABASE_URL).toBe(url);
  });

  it.each([undefined, '', 'https://example.com'])('rejects %s', (url) => {
    expect(() => parseEnv({ DATABASE_URL: url })).toThrow();
  });
});

describe('parseAuthEnv', () => {
  const valid = {
    SUPABASE_URL: 'http://127.0.0.1:54331',
    SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_example',
  };

  it('accepts a URL and a key', () => {
    expect(parseAuthEnv(valid)).toEqual(valid);
  });

  it.each([
    { SUPABASE_URL: undefined },
    { SUPABASE_URL: 'postgresql://localhost' },
    { SUPABASE_PUBLISHABLE_KEY: '' },
  ])('rejects %o', (override) => {
    expect(() => parseAuthEnv({ ...valid, ...override })).toThrow();
  });
});
