import { describe, expect, it } from 'vitest';
import { clientOptions } from './posthog-options';

describe('clientOptions', () => {
  it('starts an anonymous visitor from the id the server issued', () => {
    expect(
      clientOptions('preview', 'example.test', 'visitor').bootstrap
    ).toEqual({ distinctID: 'visitor', isIdentifiedID: false });
    expect(clientOptions('preview', 'example.test').bootstrap).toEqual({});
  });

  it('scrubs event and person properties before anything is sent', () => {
    const { before_send: beforeSend } = clientOptions(
      'preview',
      'example.test'
    );
    if (typeof beforeSend !== 'function') throw new Error('no scrubber');
    const url = 'https://example.test/entries?q=secret';

    expect(
      beforeSend({
        uuid: '1',
        event: '$pageview',
        properties: { $current_url: url, title: 'secret' },
        $set: { $current_url: url },
        $set_once: { $initial_current_url: url },
      })
    ).toMatchObject({
      properties: {
        $current_url: 'https://example.test/entries',
        environment: 'preview',
      },
      $set: { $current_url: 'https://example.test/entries' },
      $set_once: { $initial_current_url: 'https://example.test/entries' },
    });
  });
});
