<script setup lang="ts">
import { useCurrentUser } from '#features/accounts/client/useCurrentUser';

const user = useCurrentUser();
</script>

<template>
  <UHeader :toggle="false">
    <template #left>
      <NuxtLink
        :to="user ? '/dashboard' : '/'"
        class="focus-visible:outline-2 focus-visible:outline-primary"
      >
        <img
          src="/brand/logo-364-60-transparent.svg"
          alt="BragDepot"
          width="364"
          height="60"
          class="-ml-1.75 h-8 w-auto max-w-none sm:-ml-3.5 sm:h-15"
        />
      </NuxtLink>
    </template>

    <template #right>
      <LayoutUserMenu v-if="user" :user="user" />
      <UButton v-else to="/auth" color="neutral" variant="outline">
        <span>Log in<span class="hidden sm:inline"> / Sign up</span></span>
      </UButton>
    </template>
  </UHeader>
</template>
