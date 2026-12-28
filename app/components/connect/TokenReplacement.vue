<script setup lang="ts">
// Blocked while the key is being saved, so that two new tokens never race.
defineProps<{ isBusy: boolean; isBlocked: boolean }>();
const emit = defineEmits<{ confirm: [] }>();
</script>

<template>
  <UModal
    title="Replace token?"
    description="The current token stops working at once, and every client using it needs the new one."
    :ui="{ content: 'before:h-1 before:shrink-0 before:hazard-stripe' }"
  >
    <UButton
      label="Replace token"
      color="neutral"
      variant="outline"
      :loading="isBusy"
      :disabled="isBlocked"
    />
    <template #footer="{ close }">
      <UButton
        label="Cancel"
        color="neutral"
        variant="outline"
        @click="close"
      />
      <UButton
        label="Replace token"
        color="error"
        variant="outline"
        @click="
          close();
          emit('confirm');
        "
      />
    </template>
  </UModal>
</template>
