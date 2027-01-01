import type { Entry } from '../shared/entry';
import { fieldName, isLacking, type OptionalField } from '../shared/lacks';

export { lackedFields, OPTIONAL_FIELDS } from '../shared/lacks';
export type { OptionalField };
export type EntryField = 'action' | OptionalField;

export const PAGE_SIZE = 20;

export const lackLabel = (field: OptionalField) => `Lacks: ${fieldName(field)}`;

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
