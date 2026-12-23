import { gzipSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { scrubFlagsBody } from './flags-body';

const json = JSON.stringify({
  token: 'phc_test',
  person_properties: {
    $initial_current_url: 'https://example.test/entries?project=secret',
  },
});

describe('scrubFlagsBody', () => {
  it('strips URL queries from person properties', () => {
    expect(JSON.parse(scrubFlagsBody(json))).toEqual({
      token: 'phc_test',
      person_properties: {
        $initial_current_url: 'https://example.test/entries',
      },
    });
  });

  it.each([
    ['gzipped', gzipSync(json).toString()],
    ['base64', Buffer.from(json).toString('base64')],
  ])('refuses a %s body instead of decoding it', (_, body) => {
    expect(() => scrubFlagsBody(body)).toThrow();
  });
});
