import type { EntryContent } from './content';
import { readPeriod } from './occurred';

export const OPTIONAL_FIELDS = ['problem', 'result', 'occurred'] as const;
export type OptionalField = (typeof OPTIONAL_FIELDS)[number];

// An `occurred` that gives no date is lacking one, however it is filled in.
export const isLacking = (entry: EntryContent, field: OptionalField) =>
  field === 'occurred' ? !readPeriod(entry.occurred ?? '') : !entry[field];

export const lackedFields = (entry: EntryContent) =>
  OPTIONAL_FIELDS.filter((field) => isLacking(entry, field));

export const fieldName = (field: OptionalField) =>
  field === 'occurred' ? 'date' : field;
