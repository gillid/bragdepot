import { gzipSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { scrubFlagsBody } from './flags-body';

describe('scrubFlagsBody', () => {
  const json = JSON.stringify({
    token: 'phc_test',
    person_properties: {
      $initial_current_url: 'https://example.test/entries?project=secret',
    },
  });
  const scrubbed = {
    token: 'phc_test',
    person_properties: {
      $initial_current_url: 'https://example.test/entries',
    },
  };

  it.each([
    ['plain JSON', Buffer.from(json)],
    ['gzip', gzipSync(json)],
    ['base64', Buffer.from(Buffer.from(json).toString('base64'))],
    [
      'form data',
      Buffer.from(
        `data=${encodeURIComponent(Buffer.from(json).toString('base64'))}`
      ),
    ],
  ])('strips URL queries from a %s body', (_, body) => {
    expect(JSON.parse(scrubFlagsBody(body))).toEqual(scrubbed);
  });

  it('throws on a body it cannot read', () => {
    expect(() => scrubFlagsBody(Buffer.from('not a flags body'))).toThrow();
  });
});
