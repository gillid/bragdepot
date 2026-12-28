<template>
  <!-- The scrollbar gutter is always reserved, so a scroll lock has no width to make up. -->
  <UApp :scroll-body="false">
    <NuxtRouteAnnouncer />
    <NuxtLayout>
      <NuxtPage />
    </NuxtLayout>
  </UApp>
</template>
