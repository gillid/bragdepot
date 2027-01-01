import { useAiEnv } from '#libs/env/server/ai';

const DEFAULT_MODEL = 'deepseek/deepseek-v4.1-flash';

// The environment wins, so that a deployment can switch models without a change in code.
export const resolveModel = (requested?: string) =>
  useAiEnv().AI_MODEL ?? requested ?? DEFAULT_MODEL;
