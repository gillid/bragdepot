<script setup lang="ts">
definePageMeta({ middleware: 'guest' });
usePageTitle('Log in / Sign up');

const route = useRoute();
</script>

<template>
  <div>
    <h1 class="text-2xl">Log in / Sign up</h1>
    <p class="mt-4 text-muted">
      Your GitHub account is your BragDepot account.
    </p>
    <p v-if="route.query.error" role="alert" class="mt-4 text-error">
      GitHub sign-in did not finish. Try again.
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
