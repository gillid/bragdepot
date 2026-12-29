import { describe, expect, it } from 'vitest';
import { statusCodeOf } from './status-code';

describe('statusCodeOf', () => {
  it('reads the status of a failed request', () => {
    const failure = Object.assign(new Error('Forbidden'), { statusCode: 403 });

    expect(statusCodeOf(failure)).toBe(403);
  });

  it('gives nothing for an error without one', () => {
    expect(statusCodeOf(new Error('offline'))).toBeUndefined();
  });

  it('ignores what is not an error', () => {
    expect(statusCodeOf({ statusCode: 403 })).toBeUndefined();
  });
});
