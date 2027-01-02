import type { EntryContent } from '#features/entries/shared/content';
import { readPeriod } from '#features/entries/shared/occurred';
import { entryLength } from '#features/limits/shared/entry-length';
import type { Achievement, PushCase, Saved } from './case';
import type { PushRun } from './run-push';

export interface Score {
  // Anything wrong that fails the run.
  problems: string[];
  // Reported beside the problems, and does not fail the run.
  missed: string[];
  // Of the entries' length against the notes', when something was written.
  sizeChange?: number;
}

const textOf = ({ action, problem = '', result = '' }: EntryContent) =>
  `${action} ${problem} ${result}`;

// So that "rate-limiting" holds "rate limit".
const comparable = (text: string) => text.toLowerCase().replaceAll('-', ' ');

// A number counts only whole, so that "24" is not found in "240".
function has(text: string, words: string) {
  const wanted = comparable(words);
  const start = /^\d/.test(wanted) ? '(?<!\\d|\\d[.,])' : '';
  const end = /\d$/.test(wanted) ? '(?!\\d|[.,]\\d)' : '';
  const literal = wanted.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

  return new RegExp(start + literal + end).test(comparable(text));
}

function isSameDate(expected: string | undefined, actual: string | undefined) {
  if (expected === undefined || actual === undefined) {
    return expected === actual;
  }
  const period = readPeriod(expected);
  if (!period) return has(actual, expected);
  const read = readPeriod(actual);

  return read?.from === period.from && read.to === period.to;
}

// Reworded, the one entry written is still the one that was wanted.
function entryOf(about: string, entries: EntryContent[], wanted: number) {
  const found = entries.find((written) => has(textOf(written), about));
  const only = wanted === 1 && entries.length === 1 ? entries[0] : undefined;

  return found ?? only;
}

// A date is made up unless a case asks for it, whichever entry carries it.
function strayDates(
  others: EntryContent[],
  achievements: Achievement[]
): string[] {
  return others.flatMap(({ occurred }) => {
    const asked = achievements.some(
      (achievement) =>
        achievement.occurred && isSameDate(achievement.occurred, occurred)
    );

    return occurred && !asked ? [`date "${occurred}" where none is due`] : [];
  });
}

function savedProblems(expected: Saved, entries: EntryContent[]) {
  const [fewest, most] = expected.entries;
  const problems: string[] = [];
  if (entries.length < fewest || entries.length > most) {
    const wanted = fewest === most ? `${fewest}` : `${fewest}-${most}`;
    problems.push(`${entries.length} entries, wanted ${wanted}`);
  }
  const { achievements = [] } = expected;
  const checked = new Set<EntryContent>();
  for (const { about, occurred, unstated = [] } of achievements) {
    const entry = entryOf(about, entries, achievements.length);
    if (!entry) {
      if (occurred || unstated.length) {
        problems.push(`no entry has "${about}", to check its date and fields`);
      }
      continue;
    }
    checked.add(entry);
    for (const field of unstated) {
      if (entry[field]) problems.push(`padded ${field} of "${about}"`);
    }
    if (!isSameDate(occurred, entry.occurred)) {
      const got = entry.occurred ?? 'none';
      problems.push(`date of "${about}": ${got}, wanted ${occurred ?? 'none'}`);
    }
  }
  const others = entries.filter((entry) => !checked.has(entry));
  problems.push(...strayDates(others, achievements));
  const written = entries
    .map((entry) => `${textOf(entry)} ${entry.occurred ?? ''}`)
    .join(' ');
  for (const words of expected.never ?? []) {
    if (has(written, words)) problems.push(`made up "${words}"`);
  }

  return problems;
}

function missedFrom(expected: Saved, entries: EntryContent[]) {
  const written = entries.map(textOf).join(' ');
  const wanted = [
    ...(expected.achievements ?? []).map(({ about }) => about),
    ...(expected.keep ?? []),
  ];

  return [...new Set(wanted)].filter((words) => !has(written, words));
}

export function score(
  { notes, expect }: PushCase,
  { outcome, reason, entries, durationMs }: PushRun,
  budgetMs: number
): Score {
  const problems: string[] = [];
  if (outcome !== expect.outcome) {
    const why = reason ? ` (${reason})` : '';
    problems.push(`${outcome}${why}, wanted ${expect.outcome}`);
  }
  if (durationMs > budgetMs) problems.push(`over ${budgetMs / 1000} s`);
  const length = entries.reduce((sum, entry) => sum + entryLength(entry), 0);
  const sizeChange = entries.length
    ? length / [...notes].length - 1
    : undefined;
  if (expect.outcome !== 'saved' || !entries.length) {
    return { problems, missed: [], sizeChange };
  }

  return {
    problems: [...problems, ...savedProblems(expect, entries)],
    missed: missedFrom(expect, entries),
    sizeChange,
  };
}
