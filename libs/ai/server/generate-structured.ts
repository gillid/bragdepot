import { createGateway, generateText, Output, type FlexibleSchema } from 'ai';
import { z } from 'zod';
import { useAiEnv } from '#libs/env/server/ai';
import { DEFAULT_TIMEOUT_MS, ModelError, type ModelCall } from './model-call';
import { VERIFIED_PROVIDERS } from './providers';
import { usedBy } from './used-by';

// Cheap on purpose, until there are evals to choose by.
const DEFAULT_MODEL = 'deepseek/deepseek-v4.1-flash';

const statusSchema = z.object({ statusCode: z.number() });

export interface StructuredRequest<Result> {
  schema: FlexibleSchema<Result>;
  system: string;
  prompt: string;
  model?: string;
  providers?: string[];
  reasoning?: Parameters<typeof generateText>[0]['reasoning'];
  // For the complete answer, as nothing is streamed.
  timeoutMs?: number;
  onCall?: (call: ModelCall) => void;
}

export async function generateStructured<Result>({
  schema,
  system,
  prompt,
  model = DEFAULT_MODEL,
  providers = VERIFIED_PROVIDERS,
  // Reasoning took a long note from about 4 seconds to over 20.
  reasoning = 'none',
  timeoutMs = DEFAULT_TIMEOUT_MS,
  onCall,
}: StructuredRequest<Result>) {
  const gateway = createGateway({ apiKey: useAiEnv().AI_GATEWAY_API_KEY });
  const started = Date.now();
  let used = usedBy();
  const measured = () => ({ model, durationMs: Date.now() - started, ...used });

  try {
    const { output } = await generateText({
      model: gateway(model),
      instructions: system,
      prompt,
      output: Output.object({ schema }),
      reasoning,
      timeout: timeoutMs,
      // A retry would spend the timeout waiting, and hide a rate limit behind it.
      maxRetries: 0,
      providerOptions: {
        gateway: {
          only: providers,
          order: providers,
          // Otherwise the gateway keeps to whichever provider answered last.
          sessionAffinity: false,
          disallowPromptTraining: true,
          zeroDataRetention: true,
        },
      },
      // Runs before the answer is read, so that a bad one is still accounted for.
      onStepEnd: (step) => {
        used = usedBy(step);
      },
    });
    const call: ModelCall = measured();
    onCall?.(call);

    return { output, call };
  } catch (error) {
    // The SDK's errors carry the request and the answer: only the kind of failure leaves.
    const name = error instanceof Error ? error.name : 'Unknown';
    const status = statusSchema.safeParse(error).data?.statusCode;
    onCall?.({ ...measured(), errorName: name, httpStatus: status });
    throw new ModelError(name, status);
  }
}
