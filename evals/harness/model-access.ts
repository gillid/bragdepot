import { existsSync } from 'node:fs';
import { useAiEnv } from '#libs/env/server/ai';

export function requireModelAccess() {
  if (existsSync('.env')) process.loadEnvFile('.env');
  const { AI_STAND_IN, AI_GATEWAY_API_KEY } = useAiEnv();
  if (AI_STAND_IN) throw new Error('Unset AI_STAND_IN: evals ask the model');
  if (!AI_GATEWAY_API_KEY) throw new Error('Set AI_GATEWAY_API_KEY in .env');
}
