<script setup lang="ts">
import type { KeyReplacement } from '../shared/replacement';
import KeyField from './KeyField.vue';

const props = defineProps<{
  isBusy: boolean;
  isBlocked: boolean;
  replace: (replaces: KeyReplacement) => Promise<boolean>;
}>();
const emit = defineEmits<{ replaced: [] }>();
// Given by the page, as entries build on keys and not the other way round.
defineSlots<{
  backup(props: {
    currentKey: string;
    isBusy: boolean;
    onBusy: (isBusy: boolean) => void;
  }): unknown;
}>();

let isReplaced = false;
const isOpen = ref(false);
const isLost = ref(false);
const currentKey = ref('');
// Replacing under a running backup would fail it, leaving none of the old state.
const isBackingUp = ref(false);
const onBackupBusy = (value: boolean) => (isBackingUp.value = value);

watch(isOpen, () => {
  isLost.value = false;
  currentKey.value = '';
  isBackingUp.value = false;
});

async function submit() {
  const current = currentKey.value.trim();
  if (props.isBusy || isBackingUp.value) return;
  if (!isLost.value && !current) return;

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
        : 'Your entries are re-encrypted with a new key, and every client using the current one needs it.'
    "
    :dismissible="!isBusy"
    :close="!isBusy"
    :ui="{ content: 'before:h-1 before:shrink-0 before:hazard-stripe' }"
  >
    <UButton
      label="Replace key"
      color="neutral"
      variant="outline"
      :disabled="isBlocked"
    />
    <template #body>
      <p class="text-sm font-medium">
        {{
          isLost
            ? 'Stay on this page until it finishes.'
            : 'Download a backup first. Then stay on this page until it finishes.'
        }}
      </p>
      <template v-if="!isLost">
        <KeyField
          v-model="currentKey"
          class="mt-4"
          :is-disabled="isBusy"
          @keydown.enter="submit"
        />
        <div class="mt-4">
          <slot
            name="backup"
            :current-key="currentKey.trim()"
            :is-busy="isBusy"
            :on-busy="onBackupBusy"
          />
        </div>
        <UButton
          label="I lost my key"
          color="neutral"
          variant="link"
          class="mt-2 px-0 underline"
          :disabled="isBusy || isBackingUp"
          @click="isLost = true"
        />
      </template>
    </template>
    <template #footer="{ close }">
      <UButton
        label="Cancel"
        color="neutral"
        variant="outline"
        :disabled="isBusy"
        @click="close"
      />
      <UButton
        :label="isLost ? 'Delete entries and replace' : 'Replace key'"
        color="error"
        variant="outline"
        :disabled="isBackingUp || (!isLost && !currentKey.trim())"
        :loading="isBusy"
        @click="submit"
      />
    </template>
  </UModal>
</template>
