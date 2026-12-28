<script setup lang="ts">
const route = useRoute();
</script>

<template>
  <div class="flex min-h-dvh flex-col">
    <LayoutHeader />
    <UContainer class="w-full flex-1 py-8 lg:flex lg:gap-16">
      <LayoutSidebar
        v-if="route.meta.sidebar"
        class="hidden w-56 shrink-0 lg:block"
      />
      <main
        class="min-w-0 lg:flex-1"
        :class="{ 'max-w-176': !route.meta.wide }"
      >
        <slot />
      </main>
    </UContainer>
    <LayoutFooter />
    <LayoutCookieNotice />
  </div>
</template>
