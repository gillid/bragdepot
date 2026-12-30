<script setup lang="ts">
import { syncOtherTabs } from '#libs/tabs/client/sync-tabs';
import { accountPages } from './account-pages';
import { useCurrentUser } from '#features/accounts/client/useCurrentUser';
import type { DropdownMenuItem } from '@nuxt/ui';
import type { CurrentUser } from '#libs/http/shared/current-user';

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
  syncOtherTabs();
  currentUser.value = null;
  await navigateTo('/');
}

const items: DropdownMenuItem[][] = [
  accountPages,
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
