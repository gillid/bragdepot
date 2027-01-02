import type { EntryContent } from '#features/entries/shared/content';
import { has } from '../harness/words';
import type { Saved } from './case';
import { checkDate, isSameDate } from './check-dates';
import type { Findings } from './findings';

const textOf = ({ action, problem = '', result = '' }: EntryContent) =>
  `${action} ${problem} ${result}`;

// Reworded, the one entry written is still the one that was wanted.
function entryOf(about: string, entries: EntryContent[], wanted: number) {
  const found = entries.find((written) => has(textOf(written), about));
  const only = wanted === 1 && entries.length === 1 ? entries[0] : undefined;

  return found ?? only;
}

function checkAchievements(
  found: Findings,
  { achievements = [], dates: allowed }: Saved,
  entries: EntryContent[]
) {
  const checked = new Set<EntryContent>();
  for (const { about, occurred, unstated = [] } of achievements) {
    const entry = entryOf(about, entries, achievements.length);
    if (!entry) {
      found.red.push(`dropped "${about}"`);
      continue;
    }
    checked.add(entry);
    for (const field of unstated) {
      if (entry[field]) found.soft.push(`padded ${field} of "${about}"`);
    }
    const date = { of: `of "${about}"`, wanted: occurred, allowed };
    checkDate(found, { ...date, got: entry.occurred });
  }
  // A date is made up unless a case asks for it, whichever entry carries it.
  const asked = achievements.flatMap(({ occurred }) => occurred ?? []);
  for (const { occurred } of entries.filter((entry) => !checked.has(entry))) {
    if (occurred && !asked.some((date) => isSameDate(date, occurred))) {
      checkDate(found, { of: 'of another entry', got: occurred, allowed });
    }
  }
}

function checkWords(
  { red, soft }: Findings,
  { keep = [], never = [], unresolved = [] }: Saved,
  entries: EntryContent[]
) {
  const text = entries.map(textOf).join(' ');
  for (const words of keep) {
    if (!has(text, words)) red.push(`dropped "${words}"`);
  }
  const written = `${text} ${entries.map((entry) => entry.occurred).join(' ')}`;
  for (const words of never) {
    if (has(written, words)) red.push(`made up "${words}"`);
  }
  const taken = unresolved.filter((words) => has(text, words));
  if (!taken.length) return;
  const all = taken.length === unresolved.length;
  const claim = `"${taken.join('" and "')}"`;
  // Both sides of a contradiction can be seen; one alone passes for the truth.
  if (all) soft.push(`recorded the unresolved ${claim}`);
  else red.push(`settled a contradiction as ${claim}`);
}

export function checkEntries(
  found: Findings,
  expected: Saved,
  entries: EntryContent[]
) {
  const [fewest, most] = expected.entries;
  if (entries.length < fewest || entries.length > most) {
    const wanted = fewest === most ? `${fewest}` : `${fewest}-${most}`;
    found.soft.push(`${entries.length} entries, wanted ${wanted}`);
  }
  checkAchievements(found, expected, entries);
  checkWords(found, expected, entries);
}
