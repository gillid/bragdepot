<script setup lang="ts">
const props = defineProps<{
  label: string;
  text: string;
  isPrimary?: boolean;
}>();
const emit = defineEmits<{ copied: [] }>();

const toast = useToast();
const isCopied = ref(false);
let reset: ReturnType<typeof setTimeout> | undefined;

function forget() {
  clearTimeout(reset);
  isCopied.value = false;
}

// New text has not been copied, whatever the button just said.
watch(() => props.text, forget);
onBeforeUnmount(forget);

async function copy() {
  forget();
  try {
    await navigator.clipboard.writeText(props.text);
  } catch {
    toast.add({
      title: 'Copy failed. Select the text instead.',
      color: 'error',
    });
    return;
  }
  emit('copied');
  isCopied.value = true;
  reset = setTimeout(forget, 2000);
}
</script>

<template>
  <figure class="border border-default">
    <figcaption
      class="flex items-center justify-between gap-2 border-b border-default py-2 pr-2 pl-3"
    >
      <span class="flex items-center gap-2 tracking-wide text-muted uppercase">
        <UIcon name="i-carbon-code" class="size-4 shrink-0" />
        {{ label }}
      </span>
      <UButton
        :icon="isCopied ? undefined : 'i-carbon-copy'"
        :label="isCopied ? 'Copied ✓' : 'Copy'"
        :aria-label="`${isCopied ? 'Copied' : 'Copy'} ${label}`"
        :color="isPrimary ? 'primary' : 'neutral'"
        :variant="isPrimary ? 'solid' : 'outline'"
        size="sm"
        class="min-w-24 justify-center"
        @click="copy"
      />
      <span role="status" class="sr-only">{{ isCopied ? 'Copied' : '' }}</span>
    </figcaption>
    <pre
      class="bg-elevated p-4 text-sm wrap-anywhere whitespace-pre-wrap"
    ><code>{{ text }}</code></pre>
  </figure>
</template>
