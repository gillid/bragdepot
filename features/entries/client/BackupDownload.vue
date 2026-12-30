<script setup lang="ts">
import { useSessionApi } from '#features/accounts/client/useSessionApi';
import { useCurrentUser } from '#features/accounts/client/useCurrentUser';
import {
  forgetKey,
  rememberKey,
} from '#features/encryption-keys/client/remembered-key';
import { isRefusal } from '#libs/http/client/is-refusal';
import { ENCRYPTION_KEY_HEADER } from '#libs/encryption/shared/key-header';
import { BACKUP_FILENAME } from '../shared/backup';
import { backupFailureTitle } from './backup-failure-title';

const props = defineProps<{
  encryptionKey: string;
  isDisabled?: boolean;
  isPrimary?: boolean;
}>();

const emit = defineEmits<{ busy: [isBusy: boolean] }>();

const api = useSessionApi();
const currentUser = useCurrentUser();
const toast = useToast();
const isBusy = ref(false);

function saveFile(content: unknown) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(
    new Blob([JSON.stringify(content, null, 2)], { type: 'application/json' })
  );
  link.download = BACKUP_FILENAME;
  link.click();
  URL.revokeObjectURL(link.href);
}

async function download() {
  const userId = currentUser.value?.id ?? '';
  const key = props.encryptionKey;
  isBusy.value = true;
  emit('busy', true);
  try {
    const backup = await api('/api/backup', {
      headers: { [ENCRYPTION_KEY_HEADER]: key },
    });
    // Not after a logout during the request, which has already cleared the keys.
    if (currentUser.value?.id === userId) rememberKey(userId, key);
    saveFile(backup);
  } catch (error) {
    if (isRefusal(error, 'wrong_key')) forgetKey(userId, key);
    // Cleared by useSessionApi when the session has ended, and it has already moved on.
    if (currentUser.value) {
      const title = backupFailureTitle(error, 'Download failed. Try again.');
      toast.add({ title, color: 'error' });
    }
  } finally {
    isBusy.value = false;
    emit('busy', false);
  }
}
</script>

<template>
  <UButton
    label="Download backup"
    icon="i-carbon-download"
    :color="isPrimary ? 'primary' : 'neutral'"
    :variant="isPrimary ? 'solid' : 'outline'"
    :disabled="isDisabled || !encryptionKey"
    :loading="isBusy"
    @click="download"
  />
</template>
