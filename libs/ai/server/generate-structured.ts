import {
  createGateway,
  generateText,
  Output,
  type FlexibleSchema,
  type LanguageModelUsage,
} from 'ai';
import { z } from 'zod';
import { useAiEnv } from '#libs/env/server/ai';
import { ModelError, type ModelCall } from './model-call';
import { VERIFIED_PROVIDERS } from './providers';
import { resolveModel } from './resolve-model';

const DEFAULT_TIMEOUT_MS = 5000;

const gatewayMetadataSchema = z.object({
  cost: z.coerce.number().optional(),
  routing: z.object({ finalProvider: z.string() }).optional(),
});

function usedBy(step?: {
  usage: LanguageModelUsage;
  providerMetadata?: unknown;
}) {
  const metadata = z
    .object({ gateway: gatewayMetadataSchema })
    .safeParse(step?.providerMetadata).data?.gateway;

  return {
    provider: metadata?.routing?.finalProvider,
    inputTokens: step?.usage.inputTokens,
    outputTokens: step?.usage.outputTokens,
    costUsd: metadata?.cost,
  };
}

const statusSchema = z.object({ statusCode: z.number() });

export interface StructuredRequest<Result> {
  schema: FlexibleSchema<Result>;
  system: string;
  prompt: string;
  model?: string;
  // For the complete answer, as nothing is streamed.
  timeoutMs?: number;
  onCall?: (call: ModelCall) => void;
}

export async function generateStructured<Result>({
  schema,
  system,
  prompt,
  model: requested,
  timeoutMs = DEFAULT_TIMEOUT_MS,
  onCall,
}: StructuredRequest<Result>) {
  const gateway = createGateway({ apiKey: useAiEnv().AI_GATEWAY_API_KEY });
  const model = resolveModel(requested);
  const started = Date.now();
  let used = usedBy();
  const measured = () => ({ model, durationMs: Date.now() - started, ...used });

  try {
    const { output } = await generateText({
      model: gateway(model),
      instructions: system,
      prompt,
      output: Output.object({ schema }),
      // Reasoning took a long note from about 4 seconds to over 20.
      reasoning: 'none',
      timeout: timeoutMs,
      // A retry would spend the timeout waiting, and hide a rate limit behind it.
      maxRetries: 0,
      providerOptions: {
        gateway: {
          only: VERIFIED_PROVIDERS,
          sort: 'cost',
          disallowPromptTraining: true,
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
