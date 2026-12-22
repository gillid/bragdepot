<script setup lang="ts">
const props = withDefaults(defineProps<{ title: string; note?: string }>(), {
  note: 'Not built yet.',
});

usePageTitle(props.title);
</script>

<template>
  <h1 class="text-2xl">{{ title }}</h1>
  <p class="mt-4 text-muted">{{ note }}</p>
</template>
