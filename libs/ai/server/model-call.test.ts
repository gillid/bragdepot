import { describe, expect, it } from 'vitest';
import { totalUse } from './model-call';

describe('the use of an operation', () => {
  it('adds up its requests', () => {
    const call = { model: 'some/model', durationMs: 1 };

    expect(
      totalUse([
        { ...call, inputTokens: 100, outputTokens: 20, costUsd: 0.0002 },
        { ...call, inputTokens: 50, costUsd: 0.000034 },
      ])
    ).toEqual({
      model: 'some/model',
      inputTokens: 150,
      outputTokens: 20,
      costMicroUsd: 234,
    });
  });
});
