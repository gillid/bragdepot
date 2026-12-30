<script setup lang="ts">
import KeyField from '#features/encryption-keys/client/KeyField.vue';
import BackupDownload from '#features/entries/client/BackupDownload.vue';
import BackupRestore from '#features/entries/client/BackupRestore.vue';

definePageMeta({ middleware: 'auth', sidebar: true });
useHead({ title: 'Backup' });

const currentKey = ref('');
const encryptionKey = computed(() => currentKey.value.trim());
</script>

<template>
  <div class="space-y-8">
    <div>
      <h1 class="text-2xl">Backup</h1>
      <p class="mt-4 text-muted">
        All your entries in one JSON file. The file is decrypted, so keep it
        somewhere safe.
      </p>
    </div>

    <KeyField v-model="currentKey" />

    <BackupDownload :encryption-key="encryptionKey" is-primary />

    <BackupRestore :encryption-key="encryptionKey" />
  </div>
</template>
