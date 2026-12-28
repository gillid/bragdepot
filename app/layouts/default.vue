<script setup lang="ts">
const route = useRoute();
</script>

<template>
  <div class="flex min-h-dvh flex-col">
    <LayoutHeader />
    <main class="flex-1">
      <UContainer class="py-8 lg:flex lg:gap-16">
        <LayoutSidebar
          v-if="route.meta.sidebar"
          class="hidden w-56 shrink-0 lg:block"
        />
        <div
          class="min-w-0 lg:flex-1"
          :class="{ 'max-w-176': !route.meta.wide }"
        >
          <slot />
        </div>
      </UContainer>
    </main>
    <LayoutFooter />
    <LayoutCookieNotice />
  </div>
</template>
