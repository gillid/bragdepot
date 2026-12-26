<script setup lang="ts">
import type { DropdownMenuItem } from '@nuxt/ui';
import type { CurrentUser } from '#shared/types/auth';

defineProps<{ user: CurrentUser }>();

const currentUser = useCurrentUser();
const toast = useToast();

async function logOut() {
  try {
    await $fetch('/api/auth/logout', { method: 'POST' });
  } catch {
    toast.add({ title: 'Log out failed. Try again.', color: 'error' });
    return;
  }
  currentUser.value = null;
  await navigateTo('/');
}

const items: DropdownMenuItem[][] = [
  [
    { label: 'Dashboard', icon: 'i-carbon-list', to: '/dashboard' },
    { label: 'Access token', icon: 'i-carbon-password', to: '/access-token' },
    { label: 'Encryption key', icon: 'i-carbon-locked', to: '/encryption-key' },
    { label: 'Backup (export)', icon: 'i-carbon-download', to: '/backup' },
    { label: 'Usage', icon: 'i-carbon-meter', to: '/usage' },
    { label: 'Account', icon: 'i-carbon-user', to: '/account' },
  ],
  [
    {
      label: 'Log out',
      icon: 'i-carbon-logout',
      onSelect: logOut,
    },
  ],
];
</script>

<template>
  <UDropdownMenu :items="items" :content="{ align: 'end' }">
    <UButton
      :label="user.name"
      trailing-icon="i-carbon-chevron-down"
      color="neutral"
      variant="outline"
      class="group max-w-22 sm:max-w-48"
      :ui="{
        trailingIcon:
          'transition-transform group-data-[state=open]:rotate-180 motion-reduce:transition-none',
      }"
    />
  </UDropdownMenu>
</template>
