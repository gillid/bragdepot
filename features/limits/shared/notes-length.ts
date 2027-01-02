import { MAX_NOTES_LENGTH } from './limits';

// In code points, as the `maxLength` that agents are told counts them.
export const isNotesTooLong = (notes: string) =>
  [...notes].length > MAX_NOTES_LENGTH;
