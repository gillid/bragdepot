<script setup lang="ts">
// The value is there only right after it was made.
defineProps<{
  title: string;
  status: string;
  valueLabel: string;
  value?: string;
}>();
defineEmits<{ copied: [] }>();
</script>

<template>
  <section :aria-label="title" class="space-y-3 border-t border-default pt-4">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h2>{{ title }}</h2>
        <p class="text-sm text-muted">{{ status }}</p>
      </div>
      <slot />
    </div>
    <ConnectSnippet
      v-if="value"
      :label="valueLabel"
      :text="value"
      @copied="$emit('copied')"
    />
  </section>
</template>
