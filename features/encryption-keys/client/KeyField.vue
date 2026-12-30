<script setup lang="ts">
import { useCurrentUser } from '#features/accounts/client/useCurrentUser';
import { readRememberedKey } from './remembered-key';

defineProps<{ isDisabled?: boolean; isRequired?: boolean }>();
const key = defineModel<string>({ required: true });
const currentUser = useCurrentUser();

// After mount, since the server render has no session storage.
onMounted(() => {
  key.value ||= readRememberedKey(currentUser.value?.id ?? '') ?? '';
});
</script>

<template>
  <!-- One root, so that what a caller sets, such as a key listener, reaches it. -->
  <div>
    <!-- What a password manager files the key under, in place of a guess such as an email. -->
    <input
      type="text"
      autocomplete="username"
      :value="`Encryption key (${currentUser?.name})`"
      readonly
      class="hidden"
    />
    <UFormField label="Current key">
      <UInput
        v-model="key"
        type="password"
        autocomplete="current-password"
        class="w-full"
        :disabled="isDisabled"
        :required="isRequired"
      />
    </UFormField>
  </div>
</template>
