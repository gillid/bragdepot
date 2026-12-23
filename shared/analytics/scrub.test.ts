import { describe, expect, it } from 'vitest';
import { scrubProperties } from './scrub';

describe('scrubProperties', () => {
  it('redacts every exception message and keeps the type', () => {
    const properties = {
      $exception_message: 'shipped the secret project',
      $exception_list: [
        { type: 'SyntaxError', value: 'bad token in "my brag"' },
        { type: 'Error', value: 'cause quoting my brag' },
      ],
    };

    expect(scrubProperties(properties)).toEqual({
      $exception_list: [
        { type: 'SyntaxError', value: '[redacted]' },
        { type: 'Error', value: '[redacted]' },
      ],
    });
  });

  it('keeps only frames that point at code, not lines of the message', () => {
    const server = { filename: '.output/server/chunks/a.mjs', lineno: 3 };
    const browser = { filename: 'https://example.test/_nuxt/a.js', lineno: 1 };
    const frames = [
      server,
      browser,
      { filename: 'what I shipped' },
      { filename: 'meeting about my brag at 10', lineno: 30 },
    ];

    expect(
      scrubProperties({ $exception_list: [{ stacktrace: { frames } }] })
    ).toEqual({
      $exception_list: [
        { value: '[redacted]', stacktrace: { frames: [server, browser] } },
      ],
    });
  });

  it('drops page titles', () => {
    expect(scrubProperties({ title: 'my brag', plan: 'free' })).toEqual({
      plan: 'free',
    });
  });

  it('masks ids and drops query and hash from URLs, however nested', () => {
    const id = '3f2504e0-4f89-11d3-9a0c-0305e82c3301';
    const properties = {
      $current_url: `https://example.test/entries/${id}?q=secret#part`,
      $set_once: { $initial_pathname: `/entries/${id}` },
      plan: 'free?',
    };

    expect(scrubProperties(properties)).toEqual({
      $current_url: 'https://example.test/entries/:id',
      $set_once: { $initial_pathname: '/entries/:id' },
      plan: 'free?',
    });
  });
});
