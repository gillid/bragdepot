import { describe, expect, it } from 'vitest';
import { proxyTarget } from './target';

describe('proxyTarget', () => {
  it('sends ingestion to the API host and SDK config to the assets host', () => {
    expect(proxyTarget('e/', '?ip=0')).toEqual({
      url: 'https://eu.i.posthog.com/e/?ip=0',
      isFlags: false,
    });
    expect(proxyTarget('array/phc_test/config', '')).toEqual({
      url: 'https://eu-assets.i.posthog.com/array/phc_test/config',
      isFlags: false,
    });
  });

  it('drops the compression hint of a flags request, whose body is rewritten', () => {
    expect(proxyTarget('flags/', '?v=2&compression=base64')).toEqual({
      url: 'https://eu.i.posthog.com/flags/?v=2',
      isFlags: true,
    });
  });

  it.each(['api/projects/', 'e/../api/', 'array/../config', 's/'])(
    'refuses %s',
    (path) => {
      expect(proxyTarget(path, '')).toBeUndefined();
    }
  );
});
