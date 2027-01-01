import { z } from 'zod';

const aiEnvSchema = z.object({
  // Unset on Vercel, where the gateway takes the deployment's own token.
  AI_GATEWAY_API_KEY: z.string().min(1).optional().catch(undefined),
  AI_MODEL: z.string().min(1).optional().catch(undefined),
});

export function useAiEnv() {
  return aiEnvSchema.parse(process.env);
}
