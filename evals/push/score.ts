import { entryLength } from '#features/limits/shared/entry-length';
import type { PushCase } from './case';
import { checkEntries } from './check-entries';
import type { Findings } from './findings';
import type { PushRun } from './run-push';

export interface Score extends Findings {
  // Of the entries' length against the notes', when something was written.
  sizeChange?: number;
}

function checkOutcome(
  { red, soft }: Findings,
  wanted: PushCase['expect']['outcome'],
  { outcome, reason }: PushRun
) {
  if (outcome === wanted) return;
  const why = reason ? ` (${reason})` : '';
  const text = `${outcome}${why}, wanted ${wanted}`;
  // A refusal or a failure is told to the caller; a wrong save or silence is not.
  const unnoticed =
    (wanted === 'nothing' && outcome === 'saved') ||
    (wanted === 'saved' && outcome === 'nothing');
  (unnoticed ? red : soft).push(text);
}

export function score(
  { notes, expect }: PushCase,
  run: PushRun,
  budgetMs: number
): Score {
  const found: Findings = { red: [], soft: [] };
  const { entries, durationMs } = run;
  checkOutcome(found, expect.outcome, run);
  if (durationMs > budgetMs) found.soft.push(`over ${budgetMs / 1000} s`);
  // A refused draft is never saved, and the caller is told.
  if (expect.outcome === 'saved' && run.outcome === 'saved') {
    checkEntries(found, expect, entries);
  }
  const length = entries.reduce((sum, entry) => sum + entryLength(entry), 0);

  return {
    ...found,
    sizeChange: entries.length ? length / [...notes].length - 1 : undefined,
  };
}
