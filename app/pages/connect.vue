<script setup lang="ts">
import { createEncryptionKey } from '#shared/encryption/create-key';
import type { KeyReplacement } from '#shared/encryption/replacement';

definePageMeta({ middleware: 'auth', sidebar: true });
usePageTitle('Connect');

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

const isLoaded = computed(() => Boolean(token.value && key.value));
const isSetUp = computed(() =>
  Boolean(token.value?.exists && key.value?.exists)
);

async function setUp() {
  if (!key.value?.exists && !(await save(createEncryptionKey()))) return;

  // Without a key nothing worked yet, so replacing an older token loses nothing.
  await generate();
}

function replaceKey(replaces: KeyReplacement) {
  // An unconfirmed key may be the one in use, so a retry must not discard it.
  const pending = isUnconfirmed.value ? newKey.value : undefined;

  return save(pending ?? createEncryptionKey(), replaces);
}

// The button that was pressed is gone or was disabled, which drops keyboard focus.
const prompt = useTemplateRef('prompt');
watch([newToken, newKey], () => prompt.value?.focus(), { flush: 'post' });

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
        <ConnectSetup
          :token="newToken"
          :encryption-key="newKey"
          :is-primary="isSetUp && Boolean(newToken || newKey)"
        />
      </div>

      <ConnectCredential
        v-if="token?.exists || newToken"
        title="Access token"
        :status="tokenStatus"
        value-label="New token"
        :value="newToken"
      >
        <!-- Not on a failed reload, where replacing would wipe what is on screen. -->
        <ConnectTokenReplacement
          v-if="isLoaded"
          :is-busy="isTokenBusy"
          :is-blocked="isKeyBusy"
          @confirm="generate"
        />
      </ConnectCredential>
      <ConnectCredential
        v-if="key?.exists || newKey"
        title="Encryption key"
        :status="
          isUnconfirmed
            ? 'Not confirmed: it may or may not be in use. Keep your old key too, and check with ping.'
            : 'Only you have it. Keep a copy: it cannot be recovered.'
        "
        value-label="New key"
        :value="newKey"
      >
        <ConnectKeyReplacement
          v-if="isLoaded && key?.exists"
          :is-busy="isKeyBusy"
          :is-blocked="isTokenBusy"
          :replace="replaceKey"
          @replaced="prompt?.focus()"
        />
      </ConnectCredential>
    </template>
  </div>
</template>
