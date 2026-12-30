import type { Entry } from '#features/entries/shared/entry';

// The reader's own day, written as year-month-day.
const format = new Intl.DateTimeFormat('en-CA');

export const addedOn = ({ createdAt }: Entry) =>
  format.format(new Date(createdAt));
