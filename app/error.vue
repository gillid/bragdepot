<script setup lang="ts">
import type { NuxtError } from '#app';

const props = defineProps<{ error: NuxtError }>();

const message = computed(() =>
  props.error.status === 404 ? 'Page not found.' : 'Something went wrong.'
);

useHead({ title: () => `${props.error.status}` });
</script>

<template>
  <UApp>
    <NuxtRouteAnnouncer />
    <NuxtLayout>
      <h1 class="text-2xl">{{ error.status }}</h1>
      <p class="mt-4 text-muted">{{ message }}</p>
      <UButton
        label="Back to home"
        color="neutral"
        variant="outline"
        class="mt-6"
        to="/"
        external
      />
    </NuxtLayout>
  </UApp>
</template>
