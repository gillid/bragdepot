<script setup lang="ts">
import { syncOtherTabs } from '#libs/tabs/client/sync-tabs';
import { useSessionApi } from '#features/accounts/client/useSessionApi';
import { statusCodeOf } from '#libs/http/client/status-code';
import { ENCRYPTION_KEY_HEADER } from '#libs/encryption/shared/key-header';
import { readBackupFile } from '#features/entries/client/read-backup-file';
import { useKeyedRequest } from '#features/entries/client/useKeyedRequest';

const props = defineProps<{ encryptionKey: string }>();

const api = useSessionApi();
const toast = useToast();
const send = useKeyedRequest();
const chosen = shallowRef<{ backup: object; count: number }>();
const problem = ref('');
const fileId = useId();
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
  // Another file was picked while this one was being read.
  if (target.files?.[0] !== file) return;

  if ('problem' in read) problem.value = read.problem;
  else chosen.value = read;
}

// Without a refusal code, a 400 is the file failing validation.
const failureTitle = (error: unknown) =>
  statusCodeOf(error) === 400
    ? 'That file is not a valid backup. Nothing changed.'
    : 'Restore failed. Try again.';

async function restore() {
  const key = props.encryptionKey;
  const backup = chosen.value?.backup;
  if (!backup) return;

  isBusy.value = true;
  const isRestored = await send(key, failureTitle, async (userId) => {
    await api('/api/backup', {
      method: 'POST',
      headers: { [ENCRYPTION_KEY_HEADER]: key },
      body: { userId, backup },
    });
  });
  if (isRestored) {
    syncOtherTabs();
    toast.add({ title: 'Backup restored ✓' });
  }
  isBusy.value = false;
  isOpen.value = false;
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
      <!-- Not UInput, which binds a value and so empties a file field on re-render. -->
      <div class="space-y-1 text-sm">
        <label :for="fileId" class="block">Backup file</label>
        <input
          :id="fileId"
          type="file"
          accept="application/json,.json"
          class="w-full bg-default px-2.5 py-1.5 ring ring-accented ring-inset file:mr-2 file:cursor-pointer file:text-muted focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none"
          :disabled="isBusy"
          :aria-invalid="Boolean(problem)"
          :aria-describedby="problem ? `${fileId}-problem` : undefined"
          @change="choose"
        />
        <p
          v-if="problem"
          :id="`${fileId}-problem`"
          role="alert"
          class="text-error"
        >
          {{ problem }}
        </p>
      </div>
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
