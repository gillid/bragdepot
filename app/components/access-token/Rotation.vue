<script setup lang="ts">
defineProps<{ isBusy: boolean }>();
const emit = defineEmits<{ confirm: [] }>();
</script>

<template>
  <UModal
    title="Rotate token?"
    description="The current token stops working at once, and every client using it needs the new one."
    :ui="{ content: 'before:h-1 before:shrink-0 before:hazard-stripe' }"
  >
    <UButton
      label="Rotate"
      color="neutral"
      variant="outline"
      :loading="isBusy"
    />
    <template #footer="{ close }">
      <UButton
        label="Cancel"
        color="neutral"
        variant="outline"
        @click="close"
      />
      <UButton
        label="Rotate token"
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
