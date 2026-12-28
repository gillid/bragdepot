<script setup lang="ts">
definePageMeta({ middleware: 'auth', sidebar: true });
usePageTitle('Account');

const user = useCurrentUser();
</script>

<template>
  <div>
    <h1 class="text-2xl">Account</h1>
    <p v-if="user" class="mt-4 text-muted">
      Signed in with GitHub as <span class="text-default">{{ user.name }}</span>
    </p>
    <AccountDeletion class="mt-8" />
  </div>
</template>
