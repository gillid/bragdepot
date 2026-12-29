<script setup lang="ts">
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
  markCopied,
} = useEncryptionKey();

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
  await generate();
  if (newToken.value) await focusPrompt();
}

async function replaceToken() {
  await generate();
  if (newToken.value) await focusPrompt();
}

const keyStatus = computed(() => {
  if (isUnconfirmed.value) {
    return key.value?.exists
      ? 'Not confirmed: your old key may still be in use. Keep both, and retry.'
      : 'Not confirmed. Set up again to send it once more.';
  }

  return newKey.value
    ? 'Only you have it. Copy it: this browser holds it until you do.'
    : 'Only you have it. Keep a copy: it cannot be recovered.';
});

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
          @copied="markCopied"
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
          @confirm="replaceToken"
        />
      </ConnectCredential>
      <ConnectCredential
        v-if="key?.exists || newKey"
        title="Encryption key"
        :status="keyStatus"
        value-label="New key"
        :value="newKey"
        @copied="markCopied"
      >
        <ConnectKeyReplacement
          v-if="isLoaded && key?.exists"
          :is-busy="isKeyBusy"
          :is-blocked="isTokenBusy"
          :is-retry="isUnconfirmed"
          :replace="save"
          @replaced="focusPrompt"
        />
      </ConnectCredential>
    </template>
  </div>
</template>
