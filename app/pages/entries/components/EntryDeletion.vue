<script setup lang="ts">
import type { Entry } from '#features/entries/shared/entry';
import { addedOn } from './added-on';
import { trackInBrowser } from '#libs/analytics/client/track';

const props = defineProps<{
  // The entry to delete, while asking.
  target?: Entry;
  remove: (id: string) => Promise<boolean>;
  restoreFocus: (event: Event) => void;
}>();
const emit = defineEmits<{ close: [] }>();

function cancel() {
  trackInBrowser('entry_deletion_cancelled', {});
  emit('close');
}

const toast = useToast();
const isBusy = ref(false);

async function deleteEntry() {
  const id = props.target?.id;
  if (!id) return;

  isBusy.value = true;
  if (await props.remove(id)) toast.add({ title: 'Entry deleted ✓' });
  isBusy.value = false;
  emit('close');
}
</script>

<template>
  <UModal
    :open="Boolean(target)"
    title="Delete entry?"
    :description="
      target
        ? `The entry added ${addedOn(target)} will be removed. This cannot be undone.`
        : ''
    "
    :dismissible="!isBusy"
    :close="!isBusy"
    :content="{ onCloseAutoFocus: restoreFocus }"
    :ui="{ content: 'before:h-1 before:shrink-0 before:hazard-stripe' }"
    @update:open="(isOpen: boolean) => isOpen || cancel()"
  >
    <template #body>
      <p class="line-clamp-4 break-words whitespace-pre-wrap">
        {{ target?.action }}
      </p>
    </template>
    <template #footer>
      <UButton
        label="Cancel"
        color="neutral"
        variant="outline"
        :disabled="isBusy"
        @click="cancel"
      />
      <UButton
        label="Delete for good"
        color="error"
        variant="outline"
        :loading="isBusy"
        @click="deleteEntry"
      />
    </template>
  </UModal>
</template>
