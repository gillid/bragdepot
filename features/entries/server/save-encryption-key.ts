import type { H3Event } from 'h3';
import { requireShownAccount } from '#features/accounts/server/require-shown-account';
import { registerEncryptionKey } from '#features/encryption-keys/server/encryption-key';
import type { KeyReplacement } from '#features/encryption-keys/shared/replacement';
import { replaceKey } from './replace-key';

export async function saveEncryptionKey(
  event: H3Event,
  userId: string,
  change: {
    // The account the page shows.
    userId: string;
    key: string;
    // Absent for a first key.
    replaces?: KeyReplacement;
  }
) {
  requireShownAccount(userId, change.userId);

  if (change.replaces) {
    await replaceKey(event, userId, change.key, change.replaces);
  } else {
    await registerEncryptionKey(event, userId, change.key);
  }
}
