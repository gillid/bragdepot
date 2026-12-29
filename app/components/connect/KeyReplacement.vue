<script setup lang="ts">
import type { KeyReplacement } from '#shared/encryption/replacement';

const props = defineProps<{
  isBusy: boolean;
  isBlocked: boolean;
  // The last new key is unconfirmed, and is the one sent again.
  isRetry: boolean;
  replace: (replaces: KeyReplacement) => Promise<boolean>;
}>();
const emit = defineEmits<{ replaced: [] }>();

let isReplaced = false;
const isOpen = ref(false);
const isLost = ref(false);
const currentKey = ref('');
const action = computed(() => (props.isRetry ? 'Retry' : 'Replace key'));
const title = computed(() => {
  if (isLost.value) return 'Delete all entries?';

  return props.isRetry ? 'Retry replacing the key?' : 'Replace key?';
});

watch(isOpen, () => {
  isLost.value = false;
  currentKey.value = '';
});

async function submit() {
  const current = currentKey.value.trim();
  if (props.isBusy || (!isLost.value && !current)) return;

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
    :title="title"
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
      :label="action"
      color="neutral"
      variant="outline"
      :disabled="isBlocked"
    />
    <template #body>
      <p class="text-sm font-medium">
        {{
          isLost
            ? 'Stay on this page until it finishes.'
            : 'Back up first: ask your agent to pull all your entries and save them to a file. Then stay on this page until it finishes.'
        }}
      </p>
      <template v-if="!isLost">
        <UFormField label="Current key" class="mt-4">
          <UInput
            v-model="currentKey"
            type="password"
            autocomplete="off"
            class="w-full"
            :disabled="isBusy"
            @keydown.enter="submit"
          />
        </UFormField>
        <UButton
          label="I lost my key"
          color="neutral"
          variant="link"
          class="mt-2 px-0 underline"
          :disabled="isBusy"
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
        :label="isLost ? 'Delete entries and replace' : action"
        color="error"
        variant="outline"
        :disabled="!isLost && !currentKey.trim()"
        :loading="isBusy"
        @click="submit"
      />
    </template>
  </UModal>
</template>
