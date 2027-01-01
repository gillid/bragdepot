import type { LanguageModelUsage } from 'ai';
import { describe, expect, it } from 'vitest';
import { usedBy } from './used-by';

// Only the token counts are read.
const usage = { inputTokens: 300, outputTokens: 60 } as LanguageModelUsage;

describe('what a request used', () => {
  it('takes the provider and cost from the gateway', () => {
    const providerMetadata = {
      gateway: { cost: '0.000027', routing: { finalProvider: 'pareto' } },
    };

    expect(usedBy({ usage, providerMetadata })).toEqual({
      provider: 'pareto',
      inputTokens: 300,
      outputTokens: 60,
      costUsd: 0.000027,
    });
  });

  it('keeps the tokens when the gateway says nothing', () => {
    expect(usedBy({ usage })).toEqual({
      inputTokens: 300,
      outputTokens: 60,
    });
  });
});
