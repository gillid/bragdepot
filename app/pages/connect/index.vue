<script setup lang="ts">
import { useAccessToken } from '#features/access-tokens/client/useAccessToken';
import TokenReplacement from '#features/access-tokens/client/TokenReplacement.vue';
import KeyReplacement from '#features/encryption-keys/client/KeyReplacement.vue';
import { useEncryptionKey } from '#features/encryption-keys/client/useEncryptionKey';
import { useBackupDownload } from '#features/entries/client/useBackupDownload';
import Credential from './components/Credential.vue';
import Setup from './components/Setup.vue';

definePageMeta({ middleware: 'auth', sidebar: true });
useHead({ title: 'Connect' });

const {
  state: token,
  error: tokenError,
  newToken,
  isBusy: isTokenBusy,
  generate,
} = useAccessToken();
const {
  state: key,
  error: keyError,
  newKey,
  isUnconfirmed,
  isBusy: isKeyBusy,
  save,
} = useEncryptionKey();
const downloadBackup = useBackupDownload();
// A retry of an unconfirmed key was backed up the first time, and the old key may be gone.
const backUp = async (currentKey: string) =>
  isUnconfirmed.value || downloadBackup(currentKey);

const isLoaded = computed(() => Boolean(token.value && key.value));
const isSetUp = computed(() =>
  Boolean(token.value?.exists && key.value?.exists)
);

// The button that was pressed is gone or was disabled, which drops keyboard focus.
const prompt = useTemplateRef('prompt');
async function focusPrompt() {
  await nextTick();
  prompt.value?.focus();
}

async function setUp() {
  if (!key.value?.exists && !(await save())) return;

  // Without a key nothing worked yet, so replacing an older token loses nothing.
  await generateToken();
}

async function generateToken() {
  await generate();
  if (newToken.value) await focusPrompt();
}

const keyStatus = computed(() => {
  if (isUnconfirmed.value) {
    // Unknown when the reload failed too.
    if (!key.value) return 'Not confirmed: keep your old key too, and reload.';

    return key.value.exists
      ? 'Not confirmed: keep your old key too, and replace again.'
      : 'Not confirmed. Set up again to send it once more.';
  }

  return 'Only you have it. Keep a copy: it cannot be recovered.';
});

// An agent told to use an unconfirmed key would drop one that may still work.
const promptKey = computed(() =>
  isUnconfirmed.value ? undefined : newKey.value
);

const formatDate = new Intl.DateTimeFormat('en-GB', {
  dateStyle: 'medium',
  timeStyle: 'short',
});
const tokenStatus = computed(() => {
  // The fetched state is older than a new token, or missing if reloading it failed.
  const lastUsedAt = newToken.value ? null : token.value?.lastUsedAt;

  return `Last used: ${lastUsedAt ? formatDate.format(new Date(lastUsedAt)) : 'never'}`;
});
</script>

<template>
  <div class="space-y-6">
    <div>
      <h1 class="text-2xl">Connect</h1>
      <p class="mt-4 text-muted">
        Your agent needs an access token, which says who you are, and an
        encryption key, which locks your entries. Both are shown only when made.
      </p>
    </div>

    <p v-if="tokenError || keyError" role="alert" class="text-error">
      Could not load your settings.
      {{
        newToken || newKey
          ? 'Copy what is shown here before reloading.'
          : 'Reload the page.'
      }}
    </p>
    <p v-else-if="!isLoaded" role="status" class="text-muted">Loading…</p>

    <!-- A failed reload must not take away the only copy. -->
    <template v-if="isLoaded || newToken || newKey">
      <div v-if="isLoaded && !isSetUp" class="space-y-2">
        <UButton
          label="Set up"
          :loading="isKeyBusy || isTokenBusy"
          @click="setUp"
        />
        <p v-if="token?.exists" class="text-sm text-muted">
          This also replaces your current access token.
        </p>
      </div>

      <div ref="prompt" role="group" aria-label="Setup" tabindex="-1">
        <Setup
          :token="newToken"
          :encryption-key="promptKey"
          :is-primary="isSetUp && Boolean(newToken || promptKey)"
        />
      </div>

      <Credential
        v-if="token?.exists || newToken"
        title="Access token"
        :status="tokenStatus"
        value-label="New token"
        :value="newToken"
      >
        <!-- Not on a failed reload, where replacing would wipe what is on screen. -->
        <TokenReplacement
          v-if="isLoaded"
          :is-busy="isTokenBusy"
          :is-blocked="isKeyBusy"
          @confirm="generateToken"
        />
      </Credential>
      <Credential
        v-if="key?.exists || newKey"
        title="Encryption key"
        :status="keyStatus"
        value-label="New key"
        :value="newKey"
      >
        <KeyReplacement
          v-if="isLoaded && key?.exists"
          :is-busy="isKeyBusy"
          :is-blocked="isTokenBusy"
          :backup="backUp"
          :replace="save"
          @replaced="focusPrompt"
        />
      </Credential>
    </template>
  </div>
</template>
