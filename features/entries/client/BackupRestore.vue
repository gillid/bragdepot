<script setup lang="ts">
import { useSessionApi } from '#features/accounts/client/useSessionApi';
import { useCurrentUser } from '#features/accounts/client/useCurrentUser';
import {
  forgetKey,
  rememberKey,
} from '#features/encryption-keys/client/remembered-key';
import { isRefusal } from '#libs/http/client/is-refusal';
import { statusCodeOf } from '#libs/http/client/status-code';
import { ENCRYPTION_KEY_HEADER } from '#libs/encryption/shared/key-header';
import { MAX_RESTORE_BYTES } from '../shared/backup';
import { backupFailureTitle } from './backup-failure-title';
import { readBackupFile } from './read-backup-file';

const props = defineProps<{ encryptionKey: string }>();

const api = useSessionApi();
const currentUser = useCurrentUser();
const toast = useToast();
const chosen = shallowRef<Awaited<ReturnType<typeof readBackupFile>>>();
const problem = ref('');
const isOpen = ref(false);
const isBusy = ref(false);
const storedCount = ref<number>();

// Asked for on each opening, as agents add entries at any time.
watch(isOpen, async (open) => {
  storedCount.value = undefined;
  if (!open) return;

  try {
    storedCount.value = (await api('/api/entries/count')).count;
  } catch {
    // The warning holds without the number.
  }
});

const warning = computed(() => {
  const stored =
    storedCount.value === undefined ? '' : ` (${storedCount.value})`;

  return `All stored entries${stored} will be deleted and replaced by the file's entries (${chosen.value?.count}). This cannot be undone.`;
});

async function choose(event: Event) {
  const { target } = event;
  if (!(target instanceof HTMLInputElement)) return;

  const file = target.files?.[0];
  chosen.value = undefined;
  problem.value = '';
  if (!file) return;

  const read = await readBackupFile(file);
  if (!read) {
    problem.value = 'Not a BragDepot backup.';
    return;
  }
  // Compacted, as it is sent, so that indentation does not count.
  if (new Blob([JSON.stringify(read.backup)]).size > MAX_RESTORE_BYTES) {
    problem.value = 'Too large to restore.';
    return;
  }
  chosen.value = read;
}

async function restore() {
  const userId = currentUser.value?.id ?? '';
  const key = props.encryptionKey;
  if (!chosen.value) return;

  isBusy.value = true;
  try {
    await api('/api/backup', {
      method: 'POST',
      headers: { [ENCRYPTION_KEY_HEADER]: key },
      body: { userId, backup: chosen.value.backup },
    });
    // Not after a logout during the request, which has already cleared the keys.
    if (currentUser.value?.id === userId) rememberKey(userId, key);
    toast.add({ title: 'Backup restored ✓' });
  } catch (error) {
    if (isRefusal(error, 'wrong_key')) forgetKey(userId, key);
    // Cleared by useSessionApi when the session has ended, and it has already moved on.
    if (currentUser.value) {
      // Without a refusal code, a 400 is the file failing validation.
      const fallback =
        statusCodeOf(error) === 400
          ? 'That file is not a valid backup. Nothing changed.'
          : 'Restore failed. Try again.';
      const title = backupFailureTitle(error, fallback);
      toast.add({ title, color: 'error' });
    }
  } finally {
    isBusy.value = false;
    isOpen.value = false;
  }
}
</script>

<template>
  <section aria-labelledby="restore-backup">
    <div class="h-1 hazard-stripe" />
    <div class="space-y-4 border border-t-0 border-default p-4">
      <h2 id="restore-backup">Restore</h2>
      <p class="text-muted">
        Replaces all your entries with the ones in a backup file.
      </p>
      <UFormField label="Backup file" :error="problem || undefined">
        <UInput
          type="file"
          accept="application/json,.json"
          class="w-full"
          :disabled="isBusy"
          @change="choose"
        />
      </UFormField>
      <UModal
        v-model:open="isOpen"
        title="Replace all entries?"
        :description="warning"
        :dismissible="!isBusy"
        :close="!isBusy"
        :ui="{ content: 'before:h-1 before:shrink-0 before:hazard-stripe' }"
      >
        <UButton
          label="Restore"
          color="error"
          variant="outline"
          :disabled="!chosen || !encryptionKey"
        />
        <template #footer="{ close }">
          <UButton
            label="Cancel"
            color="neutral"
            variant="outline"
            :disabled="isBusy"
            @click="close"
          />
          <UButton
            label="Replace entries"
            color="error"
            variant="outline"
            :loading="isBusy"
            @click="restore"
          />
        </template>
      </UModal>
    </div>
  </section>
</template>
