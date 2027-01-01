import { z } from 'zod';

const aiEnvSchema = z.object({
  // Unset on Vercel, where the gateway takes the deployment's own token.
  AI_GATEWAY_API_KEY: z.string().min(1).optional().catch(undefined),
  AI_MODEL: z.string().min(1).optional().catch(undefined),
  // For e2e, which tests the flow and leaves the model's output to evals.
  AI_STAND_IN: z.stringbool().catch(false),
  VERCEL_ENV: z.string().optional(),
});

export function useAiEnv() {
  const env = aiEnvSchema.parse(process.env);

  return {
    ...env,
    AI_STAND_IN: env.AI_STAND_IN && env.VERCEL_ENV !== 'production',
  };
}
