<script setup lang="ts">
const props = defineProps<{ label: string; text: string }>();

const toast = useToast();

async function copy() {
  try {
    await navigator.clipboard.writeText(props.text);
  } catch {
    toast.add({
      title: 'Copy failed. Select the text instead.',
      color: 'error',
    });
    return;
  }
  toast.add({ title: 'Copied ✓' });
}
</script>

<template>
  <figure class="border border-default">
    <figcaption
      class="flex items-center justify-between gap-2 bg-elevated px-3 py-1"
    >
      <span class="tracking-wide uppercase">{{ label }}</span>
      <UButton
        icon="i-carbon-copy"
        :aria-label="`Copy ${label}`"
        color="neutral"
        variant="ghost"
        size="sm"
        @click="copy"
      />
    </figcaption>
    <pre
      class="p-3 text-sm wrap-anywhere whitespace-pre-wrap"
    ><code>{{ text }}</code></pre>
  </figure>
</template>
