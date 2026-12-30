import { useSessionApi } from '#features/accounts/client/useSessionApi';
import { ENCRYPTION_KEY_HEADER } from '#libs/encryption/shared/key-header';
import { BACKUP_FILENAME } from '../shared/backup';
import { useKeyedRequest } from './useKeyedRequest';

function saveFile(content: unknown) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(
    new Blob([JSON.stringify(content, null, 2)], { type: 'application/json' })
  );
  link.download = BACKUP_FILENAME;
  link.click();
  // Not at once: a browser may read the file only after the click has returned.
  setTimeout(() => URL.revokeObjectURL(link.href), 60_000);
}

export function useBackupDownload() {
  const api = useSessionApi();
  const send = useKeyedRequest();

  return (key: string) =>
    send(
      key,
      () => 'Backup download failed. Try again.',
      async () => {
        saveFile(
          await api('/api/backup', {
            headers: { [ENCRYPTION_KEY_HEADER]: key },
          })
        );
      }
    );
}
