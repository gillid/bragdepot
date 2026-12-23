import { describe, expect, it } from 'vitest';
import { forwardedHeaders } from './headers';

describe('forwardedHeaders', () => {
  it('forwards only the content type, user agent and client IP', () => {
    const incoming = new Headers({
      'content-type': 'text/plain',
      'user-agent': 'test-agent',
      cookie: 'session=secret',
      authorization: 'Bearer secret',
      'x-forwarded-for': '10.0.0.1',
    });

    expect(
      Object.fromEntries(forwardedHeaders(incoming, '203.0.113.7'))
    ).toEqual({
      'content-type': 'text/plain',
      'user-agent': 'test-agent',
      'x-forwarded-for': '203.0.113.7',
    });
  });
});
