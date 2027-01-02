import { describe, expect, it } from 'vitest';
import { readTargets } from './targets';

describe('readTargets', () => {
  it('reads the model, the provider and the reasoning', () => {
    expect(readTargets('acme/small@fast, acme/big@slow:low')).toEqual([
      { name: 'acme/small@fast', model: 'acme/small', provider: 'fast' },
      {
        name: 'acme/big@slow:low',
        model: 'acme/big',
        provider: 'slow',
        reasoning: 'low',
      },
    ]);
  });

  it('is empty without a list', () => {
    expect(readTargets()).toEqual([]);
  });

  it.each(['acme/small', 'acme/small@fast:lots'])('rejects %s', (name) => {
    expect(() => readTargets(name)).toThrow();
  });
});
