<script setup lang="ts">
import { useSessionApi } from '#features/accounts/client/useSessionApi';
import { ENCRYPTION_KEY_HEADER } from '#libs/encryption/shared/key-header';
import { BACKUP_FILENAME } from '#features/entries/shared/backup';
import { useKeyedRequest } from '#features/entries/client/useKeyedRequest';

const props = defineProps<{ encryptionKey: string }>();

const api = useSessionApi();
const send = useKeyedRequest();
const isBusy = ref(false);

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

async function download() {
  const key = props.encryptionKey;
  isBusy.value = true;
  await send(
    key,
    () => 'Download failed. Try again.',
    async () => {
      saveFile(
        await api('/api/backup', {
          headers: { [ENCRYPTION_KEY_HEADER]: key },
          // A refusal would be sent, and counted, a second time.
          retry: 0,
        })
      );
    }
  );
  isBusy.value = false;
}
</script>

<template>
  <UButton
    label="Download backup"
    icon="i-carbon-download"
    :disabled="!encryptionKey"
    :loading="isBusy"
    @click="download"
  />
</template>
