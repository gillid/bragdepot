<template>
  <div class="flex min-h-dvh flex-col">
    <LayoutHeader />
    <main class="flex-1">
      <UContainer class="py-8">
        <slot />
      </UContainer>
    </main>
    <LayoutFooter />
    <LayoutCookieNotice />
  </div>
</template>
