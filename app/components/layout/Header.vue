<template>
  <UHeader :toggle="false">
    <template #left>
      <NuxtLink to="/">
        <img
          src="/brand/logo-364-60-transparent.svg"
          alt="BragDepot"
          width="364"
          height="60"
          class="-ml-1.75 h-8 w-auto sm:-ml-3.5 sm:h-15"
        />
      </NuxtLink>
    </template>

    <template #right>
      <UButton label="Log in / Sign up" color="neutral" variant="outline" />
    </template>
  </UHeader>
</template>
