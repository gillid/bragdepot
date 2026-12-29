<script setup lang="ts">
definePageMeta({ middleware: 'guest' });
useHead({ title: 'Log in / Sign up' });

const route = useRoute();
const errorMessage = computed(() => {
  if (!route.query.error) return undefined;

  return route.query.error === 'session'
    ? 'Your session ended. Log in again.'
    : 'GitHub sign-in did not finish. Try again.';
});
</script>

<template>
  <div>
    <h1 class="text-2xl">Log in / Sign up</h1>
    <p class="mt-4 text-muted">
      Your GitHub account is your BragDepot account.
    </p>
    <p v-if="errorMessage" role="alert" class="mt-4 text-error">
      {{ errorMessage }}
    </p>
    <UButton
      to="/api/auth/github"
      external
      icon="i-carbon-logo-github"
      class="mt-6"
    >
      Continue with GitHub
    </UButton>
  </div>
</template>
