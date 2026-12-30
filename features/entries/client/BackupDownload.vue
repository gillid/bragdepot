<script setup lang="ts">
import { useBackupDownload } from './useBackupDownload';

const props = defineProps<{ encryptionKey: string }>();

const downloadBackup = useBackupDownload();
const isBusy = ref(false);

async function download() {
  isBusy.value = true;
  await downloadBackup(props.encryptionKey);
  isBusy.value = false;
}
</script>

<template>
  <UButton
    label="Download backup"
    icon="i-carbon-download"
    :disabled="!encryptionKey"
    :loading="isBusy"
    @click="download"
  />
</template>
