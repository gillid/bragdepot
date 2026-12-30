<script setup lang="ts">
import type { KeyReplacement } from '../shared/replacement';
import KeyField from './KeyField.vue';

const props = defineProps<{
  isBusy: boolean;
  isBlocked: boolean;
  // Given by the page, as entries build on keys and not the other way round.
  backup: (currentKey: string) => Promise<boolean>;
  replace: (replaces: KeyReplacement) => Promise<boolean>;
}>();
const emit = defineEmits<{ replaced: [] }>();

let isReplaced = false;
let isGone = false;
onBeforeUnmount(() => (isGone = true));
const isOpen = ref(false);
const isLost = ref(false);
const currentKey = ref('');
const isBackingUp = ref(false);
const isWorking = computed(() => isBackingUp.value || props.isBusy);

watch(isOpen, () => {
  isLost.value = false;
  currentKey.value = '';
});

// False when there is no backup, so that the key stays as it is.
async function backUpFirst(current: string) {
  isBackingUp.value = true;
  const isSaved = await props.backup(current);
  isBackingUp.value = false;

  // Leaving the page calls the replacement off.
  return isSaved && !isGone;
}

async function submit() {
  const current = currentKey.value.trim();
  if (isWorking.value || (!isLost.value && !current)) return;
  if (!isLost.value && !(await backUpFirst(current))) return;

  const replaces: KeyReplacement = isLost.value
    ? { discardEntries: true }
    : { currentKey: current };
  if (!(await props.replace(replaces))) return;

  isReplaced = true;
  isOpen.value = false;
}

// The dialog would hand focus back to its button, away from what changed.
function onCloseAutoFocus(event: Event) {
  if (!isReplaced) return;

  isReplaced = false;
  event.preventDefault();
  emit('replaced');
}
</script>

<template>
  <UModal
    v-model:open="isOpen"
    :content="{ onCloseAutoFocus }"
    :title="isLost ? 'Delete all entries?' : 'Replace key?'"
    :description="
      isLost
        ? 'Without the current key your entries cannot be read. All of them will be deleted, and you get a new key. This cannot be undone.'
        : 'A decrypted backup is downloaded first. Then your entries are re-encrypted with a new key, and every client using the current one needs it.'
    "
    :dismissible="!isWorking"
    :close="!isWorking"
    :ui="{ content: 'before:h-1 before:shrink-0 before:hazard-stripe' }"
  >
    <UButton
      label="Replace key"
      color="neutral"
      variant="outline"
      :disabled="isBlocked"
    />
    <template #body>
      <p class="text-sm font-medium">Stay on this page until it finishes.</p>
      <template v-if="!isLost">
        <KeyField
          v-model="currentKey"
          class="mt-4"
          :is-disabled="isWorking"
          @keydown.enter="submit"
        />
        <UButton
          label="I lost my key"
          color="neutral"
          variant="link"
          class="mt-2 px-0 underline"
          :disabled="isWorking"
          @click="isLost = true"
        />
      </template>
    </template>
    <template #footer="{ close }">
      <UButton
        label="Cancel"
        color="neutral"
        variant="outline"
        :disabled="isWorking"
        @click="close"
      />
      <UButton
        :label="isLost ? 'Delete entries and replace' : 'Replace key'"
        color="error"
        variant="outline"
        :disabled="!isLost && !currentKey.trim()"
        :loading="isWorking"
        @click="submit"
      />
    </template>
  </UModal>
</template>
