import {
  generateStructured,
  type StructuredRequest,
} from '#libs/ai/server/generate-structured';
import { weekOf } from '../../shared/occurred';
import { draftPrompt } from './prompt';
import { planSchema } from './read-plan';

export type StepOptions = Pick<
  StructuredRequest<unknown>,
  'model' | 'providers' | 'reasoning' | 'timeoutMs' | 'onCall'
>;

const WEEK_MS = 7 * 86_400_000;

export function draftPlan(notes: string, today: Date, options: StepOptions) {
  return generateStructured({
    ...options,
    schema: planSchema,
    system: draftPrompt(
      today.toISOString().slice(0, 10),
      weekOf(today),
      weekOf(new Date(today.getTime() - WEEK_MS))
    ),
    prompt: notes,
  });
}
