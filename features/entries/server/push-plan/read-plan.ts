import { z } from 'zod';
import { entryContentSchema, type EntryContent } from '../../shared/content';
import { fieldName, lackedFields } from '../../shared/lacks';

// Looser than an entry: models often write an unknown field as empty text.
export const planSchema = z.object({
  entries: z
    .array(
      z.object({
        title: z.string(),
        // May be blank: such an entry is skipped, and a model is not pushed to make one up.
        action: z.string(),
        problem: z.string().optional(),
        result: z.string().optional(),
        // Required, as a model skips an optional quote and loses the date.
        occurredQuote: z.string(),
        occurred: z.string(),
      })
    )
    // Only against a runaway reply: the longest notes cannot hold this many.
    .max(50),
});

type PlannedEntry = z.infer<typeof planSchema>['entries'][number];

const given = (text: string | undefined) => text?.trim() || undefined;

const comparable = (text: string) => text.toLowerCase().replace(/\s+/g, ' ');

// Models make up dates and placeholders, so one counts only with the words of the notes it came from.
function isQuoted(quote: string, notes: string) {
  const words = given(quote);

  return words !== undefined && comparable(notes).includes(comparable(words));
}

function readContent(planned: PlannedEntry, notes: string) {
  const { action, problem, result, occurred, occurredQuote } = planned;

  return entryContentSchema.parse({
    action,
    problem: given(problem),
    result: given(result),
    occurred: isQuoted(occurredQuote, notes) ? given(occurred) : undefined,
  });
}

// Scale is any number outside the date: rough, but it only prompts the caller.
function lacksOf(content: EntryContent) {
  const { action, problem = '', result = '' } = content;
  const lacks = lackedFields(content).map(fieldName);

  return /\d/.test(action + problem + result)
    ? lacks
    : [...lacks, 'scale' as const];
}

export function readPlan(
  { entries }: z.infer<typeof planSchema>,
  notes: string
) {
  // Without an action there is nothing to refer to.
  const done = entries.filter(({ action }) => given(action));
  const read = done.map((planned) => {
    const content = readContent(planned, notes);
    const title = given(planned.title) ?? content.action;

    return { title, content, lacks: lacksOf(content) };
  });
  // A model sometimes writes one entry twice.
  const distinct = new Map(
    read.map((entry) => [JSON.stringify(entry.content), entry])
  );

  const skipped = entries.filter(({ action }) => !given(action));

  return {
    entries: [...distinct.values()],
    actionless: new Set(skipped.map((planned) => JSON.stringify(planned))).size,
  };
}

export type Lack = ReturnType<typeof lacksOf>[number];
