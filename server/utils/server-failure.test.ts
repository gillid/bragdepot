import { describe, expect, it } from 'vitest';
import { isServerFailure } from './server-failure';

const withStatus = (statusCode: number) =>
  Object.assign(new Error('x'), { statusCode });

describe('isServerFailure', () => {
  it('reports 5xx responses and errors without a status', () => {
    expect(isServerFailure(withStatus(500))).toBe(true);
    expect(isServerFailure(new Error('x'))).toBe(true);
    expect(isServerFailure('timeout')).toBe(true);
  });

  it('ignores 4xx responses', () => {
    expect(isServerFailure(withStatus(404))).toBe(false);
    expect(isServerFailure(withStatus(400))).toBe(false);
  });
});
