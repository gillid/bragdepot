// In the reader's own locale and time zone, so only for what the browser renders.
const day = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' });
const dayAndTime = new Intl.DateTimeFormat(undefined, {
  dateStyle: 'medium',
  timeStyle: 'short',
});

export const formatDay = (iso: string) => day.format(new Date(iso));

export const formatDayAndTime = (iso: string) =>
  dayAndTime.format(new Date(iso));
