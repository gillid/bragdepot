<script setup lang="ts">
import { useCurrentUser } from '#features/accounts/client/useCurrentUser';
import { readRememberedKey } from './remembered-key';

defineProps<{ isDisabled?: boolean }>();
const key = defineModel<string>({ required: true });
const currentUser = useCurrentUser();

// After mount, since the server render has no session storage.
onMounted(() => {
  key.value ||= readRememberedKey(currentUser.value?.id ?? '') ?? '';
});
</script>

<template>
  <UFormField label="Current key">
    <UInput
      v-model="key"
      type="password"
      autocomplete="off"
      class="w-full"
      :disabled="isDisabled"
    />
  </UFormField>
</template>
