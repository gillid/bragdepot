import { MAX_ENTRY_LENGTH } from './limits';

// Of an entry's text fields together, in code points, as the `maxLength` that agents are told counts them.
export function entryLength({
  action,
  problem = '',
  result = '',
  occurred = '',
}: {
  action: string;
  problem?: string;
  result?: string;
  occurred?: string;
}) {
  return [...(action + problem + result + occurred)].length;
}

export const isEntryTooLong = (entry: Parameters<typeof entryLength>[0]) =>
  entryLength(entry) > MAX_ENTRY_LENGTH;
