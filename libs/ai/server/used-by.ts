import type { LanguageModelUsage } from 'ai';
import { z } from 'zod';

const gatewayMetadataSchema = z.object({
  cost: z.coerce.number().optional(),
  routing: z.object({ finalProvider: z.string() }).optional(),
});

// What a request used, as far as its step says.
export function usedBy(step?: {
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
