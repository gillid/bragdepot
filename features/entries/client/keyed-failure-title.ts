import {
  MAX_ENTRY_LENGTH,
  STORAGE_LIMIT_LABEL,
} from '#features/limits/shared/limits';
import { isRefusal } from '#libs/http/client/is-refusal';

export const WRONG_KEY_TITLE = 'That is not your current key. Nothing changed.';

export function keyedFailureTitle(error: unknown, fallback: string) {
  if (isRefusal(error, 'wrong_key', 'malformed_key')) {
    return WRONG_KEY_TITLE;
  }
  if (isRefusal(error, 'no_key_set')) {
    return 'No key is set up. Set one up on the Connect page.';
  }
  if (isRefusal(error, 'burst_limit')) {
    return 'Too many calls. Try again in a few seconds.';
  }
  if (isRefusal(error, 'entry_too_long')) {
    return `An entry is over ${MAX_ENTRY_LENGTH} characters. Nothing changed.`;
  }
  if (isRefusal(error, 'storage_full')) {
    return `That is over the storage limit of ${STORAGE_LIMIT_LABEL}. Nothing changed.`;
  }
  if (isRefusal(error, 'entry_not_found')) {
    return 'That entry is no longer there. Reload the page.';
  }
  if (isRefusal(error, 'account_changed')) {
    return 'You are now logged in to another account. Reload the page.';
  }

  return fallback;
}
