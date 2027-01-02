import { z } from 'zod';

const targetSchema = z.object({
  model: z.string(),
  provider: z.string(),
  reasoning: z
    .enum(['none', 'minimal', 'low', 'medium', 'high', 'xhigh'])
    .optional(),
});

export type Target = z.infer<typeof targetSchema> & { name: string };

const NAMED = /^([^@]+)@([^:]+)(?::(.+))?$/;

// A comma-separated list of `model@provider` or `model@provider:reasoning`.
export function readTargets(list = ''): Target[] {
  return list
    .split(',')
    .map((name) => name.trim())
    .filter(Boolean)
    .map((name) => {
      const [, model, provider, reasoning] = NAMED.exec(name) ?? [];

      return { name, ...targetSchema.parse({ model, provider, reasoning }) };
    });
}
