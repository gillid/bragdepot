import { DEFAULT_TIMEOUT_MS } from '#libs/ai/server/model-call';
import { useAiEnv } from '#libs/env/server/ai';
import { draftPlan, type StepOptions } from './draft';
import { readPlan } from './read-plan';
import { standInDraft } from './stand-in';

// A note near the length limit takes about 4 seconds, too close to the usual timeout.
const LONG_NOTES = 500;
const LONG_NOTES_TIMEOUT_MS = 10_000;

// How long the model may take over these notes.
export const pushTimeoutMs = (notes: string) =>
  notes.length > LONG_NOTES ? LONG_NOTES_TIMEOUT_MS : DEFAULT_TIMEOUT_MS;

// The steps from notes to entries. Further model steps, such as a review, go between these.
export async function planPush(
  notes: string,
  { today = new Date(), ...options }: StepOptions & { today?: Date } = {}
) {
  if (useAiEnv().AI_STAND_IN) return readPlan(standInDraft(notes), notes);

  const draft = await draftPlan(notes, today, {
    timeoutMs: pushTimeoutMs(notes),
    ...options,
  });

  return readPlan(draft.output, notes);
}
