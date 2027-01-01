import { generateText } from 'ai';
import { expect, it, vi } from 'vitest';
import { z } from 'zod';
import { generateStructured } from './generate-structured';

vi.mock('ai', async (importOriginal) => ({
  ...(await importOriginal<typeof import('ai')>()),
  generateText: vi.fn(),
}));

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
