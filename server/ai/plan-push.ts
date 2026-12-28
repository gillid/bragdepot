import type { EntryContent } from '#shared/entries/content';

// Placeholder until the LLM turns notes into entries: stores them as they came.
export async function planPush(notes: string): Promise<EntryContent[]> {
  return [{ action: notes }];
}
