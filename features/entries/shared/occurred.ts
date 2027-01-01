// The days an `occurred` text covers, both included, as year-month-day.
export interface Period {
  from: string;
  to: string;
}

const MONTHS = [
  'january',
  'february',
  'march',
  'april',
  'may',
  'june',
  'july',
  'august',
  'september',
  'october',
  'november',
  'december',
];

function monthNumber(name = '') {
  if (name.length < 3) return undefined;
  const index = MONTHS.findIndex((month) => month.startsWith(name));

  return index >= 0 ? index + 1 : undefined;
}

// Months and days past their end roll over, so day 0 is the last day of the month before.
const utc = (year: number, month: number, day: number) =>
  new Date(Date.UTC(year, month - 1, day));
const written = (date: Date) => date.toISOString().slice(0, 10);

const between = (from: Date, to: Date): Period => ({
  from: written(from),
  to: written(to),
});

const months = (year: number, first: number, count = 1) =>
  between(utc(year, first, 1), utc(year, first + count, 0));

function day(year: number, month: number | undefined, date: number) {
  if (!month) return undefined;
  const found = utc(year, month, date);
  // Such as 30 February, which would roll over into March.
  if (found.getUTCMonth() !== month - 1) return undefined;

  return between(found, found);
}

// ISO 8601: weeks start on Monday, and the first is the one holding 4 January.
function week(year: number, number: number) {
  const fourth = utc(year, 1, 4);
  const firstMonday = 4 - ((fourth.getUTCDay() + 6) % 7);
  const monday = firstMonday + (number - 1) * 7;
  // A week belongs to the year of its Thursday.
  if (number < 1 || utc(year, 1, monday + 3).getUTCFullYear() !== year) {
    return undefined;
  }

  return between(utc(year, 1, monday), utc(year, 1, monday + 6));
}

// The ISO 8601 week of a UTC day, such as 2026-W53.
export function weekOf(date: Date) {
  const weekday = (date.getUTCDay() + 6) % 7;
  const thursday = new Date(date);
  thursday.setUTCDate(date.getUTCDate() + 3 - weekday);
  const year = thursday.getUTCFullYear();
  const days = (thursday.getTime() - utc(year, 1, 1).getTime()) / 86_400_000;

  return `${year}-W${String(Math.floor(days / 7) + 1).padStart(2, '0')}`;
}

const DAY = '(\\d{1,2})(?:st|nd|rd|th)?';

type Reader = [RegExp, (parts: string[]) => Period | undefined];

const YEAR = '((?:19|20)\\d\\d)';
const form = (pattern: string) => new RegExp(`^${pattern}$`);

// All-numeric dates other than year first are left out, as day and month can be either way round.
const readers: Reader[] = [
  [form(YEAR), ([year]) => months(Number(year), 1, 12)],
  [
    form(`${YEAR}[-/ ](0?[1-9]|1[0-2])`),
    ([year, month]) => months(Number(year), Number(month)),
  ],
  [
    // The separator must be the same twice. A time of day after the date is ignored.
    form(`${YEAR}([-/ ])(\\d{1,2})\\2(\\d{1,2})(?:[t ]\\d\\d:.*)?`),
    ([year, , month, date]) => day(Number(year), Number(month), Number(date)),
  ],
  [
    form(`${YEAR}[- ]?w(\\d\\d)`),
    ([year, number]) => week(Number(year), Number(number)),
  ],
  [
    form(`w(\\d\\d)[- ]${YEAR}`),
    ([number, year]) => week(Number(year), Number(number)),
  ],
  [
    form(`${YEAR}[- ]?q([1-4])`),
    ([year, quarter]) => months(Number(year), Number(quarter) * 3 - 2, 3),
  ],
  [
    form(`q([1-4])[- ]${YEAR}`),
    ([quarter, year]) => months(Number(year), Number(quarter) * 3 - 2, 3),
  ],
  [
    form(`([a-z]+) ${YEAR}`),
    ([name, year]) => {
      const month = monthNumber(name);

      return month ? months(Number(year), month) : undefined;
    },
  ],
  [
    form(`${DAY} ([a-z]+) ${YEAR}`),
    ([date, name, year]) => day(Number(year), monthNumber(name), Number(date)),
  ],
  [
    form(`([a-z]+) ${DAY} ${YEAR}`),
    ([name, date, year]) => day(Number(year), monthNumber(name), Number(date)),
  ],
];

// Nothing when the text does not say which days, as with "last week" or a month without a year.
export function readPeriod(occurred: string): Period | undefined {
  const text = occurred
    .toLowerCase()
    .replace(/[.,]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  for (const [pattern, read] of readers) {
    const match = pattern.exec(text);
    if (match) return read(match.slice(1));
  }

  return undefined;
}
