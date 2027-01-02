import { generateText } from 'ai';
import { expect, it, vi } from 'vitest';
import { z } from 'zod';
import { generateStructured } from './generate-structured';

vi.mock('ai', async (importOriginal) => ({
  ...(await importOriginal<typeof import('ai')>()),
  generateText: vi.fn(),
}));

const DEFAULTS = {
  model: 'deepseek/deepseek-v4.1-flash',
  providers: ['togetherai', 'wafer'],
  reasoning: 'none',
};
const CHOSEN = {
  model: 'zai/glm-4.7-flash',
  providers: ['vertex'],
  reasoning: 'low' as const,
};

it.each([
  ['its own settings', {}, DEFAULTS],
  ['the settings of the caller', CHOSEN, CHOSEN],
])(
  'asks with %s, never of a provider that trains on prompts or keeps data',
  async (_, options, expected) => {
    vi.mocked(generateText).mockResolvedValue({} as never);
    const onCall = vi.fn();

    await generateStructured({
      ...options,
      schema: z.object({}),
      system: 'system',
      prompt: 'Fixed a timeout',
      onCall,
    });

    expect(onCall.mock.lastCall?.[0].model).toBe(expected.model);
    expect(vi.mocked(generateText).mock.lastCall?.[0]).toMatchObject({
      reasoning: expected.reasoning,
      providerOptions: {
        gateway: {
          only: expected.providers,
          order: expected.providers,
          sessionAffinity: false,
          disallowPromptTraining: true,
          zeroDataRetention: true,
        },
      },
    });
  }
);

it('lets only the kind of a failure leave, never its content', async () => {
  vi.mocked(generateText).mockRejectedValue(
    Object.assign(new Error('Bad request: Fixed a timeout at Acme'), {
      statusCode: 400,
      requestBodyValues: { prompt: 'Fixed a timeout at Acme' },
    })
  );
  const onCall = vi.fn();

  const failure = await generateStructured({
    schema: z.object({}),
    system: 'system',
    prompt: 'Fixed a timeout at Acme',
    onCall,
  }).catch((error: unknown) => error);

  expect(failure).toMatchObject({ name: 'Error', status: 400 });
  expect(onCall).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({ errorName: 'Error', httpStatus: 400 })
  );
  expect(
    JSON.stringify([failure, String(failure), onCall.mock.calls])
  ).not.toContain('Acme');
});
