import { describe, expect, it } from 'vitest';
import { scrubProperties } from './scrub';

describe('scrubProperties', () => {
  it('redacts every exception message and keeps the type and stack', () => {
    const properties = {
      $exception_message: 'shipped the secret project',
      $exception_list: [
        { type: 'SyntaxError', value: 'bad token in "my brag"', stacktrace: 1 },
        { type: 'Error', value: 'cause quoting my brag' },
      ],
    };

    expect(scrubProperties(properties)).toEqual({
      $exception_list: [
        { type: 'SyntaxError', value: '[redacted]', stacktrace: 1 },
        { type: 'Error', value: '[redacted]' },
      ],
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
