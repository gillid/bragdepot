<script setup lang="ts">
import Snippet from './Snippet.vue';

// The value is there only right after it was made.
defineProps<{
  title: string;
  status: string;
  valueLabel: string;
  value?: string;
}>();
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
    <Snippet v-if="value" :label="valueLabel" :text="value" />
  </section>
</template>
