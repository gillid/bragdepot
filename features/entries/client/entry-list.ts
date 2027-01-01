import type { Entry } from '../shared/entry';
import { readPeriod } from '../shared/occurred';

export const OPTIONAL_FIELDS = ['problem', 'result', 'occurred'] as const;
export type OptionalField = (typeof OPTIONAL_FIELDS)[number];
export type EntryField = 'action' | OptionalField;

export const PAGE_SIZE = 20;

// An `occurred` that gives no date is lacking one, however it is filled in.
const isLacking = (entry: Entry, field: OptionalField) =>
  field === 'occurred' ? !readPeriod(entry.occurred ?? '') : !entry[field];

export const lackedFields = (entry: Entry) =>
  OPTIONAL_FIELDS.filter((field) => isLacking(entry, field));

export const lackLabel = (field: OptionalField) =>
  `Lacks: ${field === 'occurred' ? 'date' : field}`;

export const countLacking = (entries: Entry[], field: OptionalField) =>
  entries.filter((entry) => isLacking(entry, field)).length;

export function findEntries(
  entries: Entry[],
  { search, lacking }: { search: string; lacking?: OptionalField }
) {
  const wanted = search.trim().toLowerCase();

  return (
    entries
      .filter((entry) => !lacking || isLacking(entry, lacking))
      .filter((entry) =>
        [entry.action, entry.problem, entry.result, entry.occurred].some(
          (text) => text?.toLowerCase().includes(wanted)
        )
      )
      // By id among equals, so that the order does not depend on how they arrived.
      .toSorted(
        (a, b) =>
          b.createdAt.localeCompare(a.createdAt) || a.id.localeCompare(b.id)
      )
  );
}

// A page past the end, as after deleting its last entry, is the last one.
export function pageOf(entries: Entry[], page: number) {
  const last = Math.max(1, Math.ceil(entries.length / PAGE_SIZE));
  const shown = Math.min(page, last);

  return {
    page: shown,
    entries: entries.slice((shown - 1) * PAGE_SIZE, shown * PAGE_SIZE),
  };
}
