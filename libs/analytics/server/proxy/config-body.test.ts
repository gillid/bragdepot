import { describe, expect, it } from 'vitest';
import { withDefaultEventPath } from './config-body';

describe('withDefaultEventPath', () => {
  it('drops the event path and keeps the other settings', () => {
    const body =
      '{"analytics":{"endpoint":"/i/v0/e/"},"hasFeatureFlags":false}';

    expect(withDefaultEventPath(body)).toBe('{"hasFeatureFlags":false}');
  });
});
