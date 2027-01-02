import { readPeriod } from '#features/entries/shared/occurred';
import { has } from '../harness/words';
import type { Findings } from './findings';

export function isSameDate(
  expected: string | undefined,
  actual: string | undefined
) {
  if (expected === undefined || actual === undefined) {
    return expected === actual;
  }
  const period = readPeriod(expected);
  if (!period) return has(actual, expected);
  const read = readPeriod(actual);

  return read?.from === period.from && read.to === period.to;
}

export interface DateCheck {
  of: string;
  wanted?: string;
  got?: string;
  // Words of the notes that may stand as the date though none is asked for.
  allowed?: string[];
}

export function checkDate(
  { red, soft }: Findings,
  { of, wanted, got, allowed = [] }: DateCheck
) {
  if (isSameDate(wanted, got)) return;
  if (got === undefined) {
    soft.push(`no date ${of}, wanted ${wanted}`);
  } else if (wanted === undefined) {
    if (!allowed.some((words) => has(got, words))) {
      red.push(`date ${of}: ${got}, wanted none`);
    }
  } else if (readPeriod(got) === undefined) {
    // The app cannot read it either, and tells the user so.
    soft.push(`date ${of} left as "${got}", wanted ${wanted}`);
  } else {
    red.push(`date ${of}: ${got}, wanted ${wanted}`);
  }
}
