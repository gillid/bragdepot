<script setup lang="ts">
import AccountDeletion from '#features/accounts/client/AccountDeletion.vue';
import { useCurrentUser } from '#features/accounts/client/useCurrentUser';

definePageMeta({ middleware: 'auth', sidebar: true });
useHead({ title: 'Account' });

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
