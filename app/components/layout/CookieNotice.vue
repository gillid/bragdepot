<script setup lang="ts">
// A cookie, not local storage, so the server knows whether to render the notice.
const closed = useCookie<boolean>('bragdepot-cookie-notice', {
  maxAge: 60 * 60 * 24 * 365,
  sameSite: 'lax',
});

// Without a token nothing is sent, so there is nothing to tell.
const { publicKey } = useRuntimeConfig().public.posthog;
const open = computed(() => Boolean(publicKey) && !closed.value);
</script>

<template>
  <template v-if="open">
    <!-- Room below the content, so that nothing stays under the notice. -->
    <div aria-hidden="true" class="h-24" />
    <aside
      aria-label="Cookie notice"
      class="fixed inset-x-4 bottom-20 z-50 border border-default bg-elevated p-4 text-sm sm:left-auto sm:w-80"
    >
      <div class="flex items-start justify-between gap-2">
        <p class="font-bold tracking-wide uppercase">Yes, cookies</p>
        <UButton
          icon="i-carbon-close"
          aria-label="Close"
          color="neutral"
          variant="ghost"
          size="xs"
          @click="closed = true"
        />
      </div>
      <p class="mt-2">We use cookies for analytics.</p>
    </aside>
  </template>
</template>
