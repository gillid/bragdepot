<script setup lang="ts">
definePageMeta({ middleware: 'auth', sidebar: true });
usePageTitle('Access token');

const { state, error, newToken, isBusy, generate } = useAccessToken();

// The button that was pressed is gone or was disabled, which drops keyboard focus.
const newTokenBlock = useTemplateRef('newTokenBlock');
watch(newTokenBlock, (block) => block?.focus());

const formatDate = new Intl.DateTimeFormat('en-GB', {
  dateStyle: 'medium',
  timeStyle: 'short',
});
const lastUsed = computed(() =>
  state.value?.lastUsedAt
    ? formatDate.format(new Date(state.value.lastUsedAt))
    : 'Never'
);
</script>

<template>
  <div class="space-y-8">
    <div>
      <h1 class="text-2xl">Access token</h1>
      <p class="mt-4 text-muted">
        Your agent sends this token to push and pull entries. You have one at a
        time, and it does not expire.
      </p>
    </div>

    <!-- Outside the states below: a failed reload must not take away the only copy. -->
    <div
      v-if="newToken"
      ref="newTokenBlock"
      role="group"
      aria-label="New token"
      tabindex="-1"
      class="space-y-2"
    >
      <p>Copy the token now, it is not shown again.</p>
      <AccessTokenSnippet label="Access token" :text="newToken" />
    </div>

    <p v-if="error" role="alert" class="text-error">
      Could not load your token.
      {{
        newToken ? 'Copy the one above before reloading.' : 'Reload the page.'
      }}
    </p>
    <p v-else-if="!state" role="status" class="text-muted">Loading…</p>
    <template v-else>
      <div v-if="state.exists" class="space-y-4">
        <dl class="flex gap-2">
          <dt class="text-muted">Last used:</dt>
          <dd>{{ lastUsed }}</dd>
        </dl>
        <AccessTokenRotation :is-busy="isBusy" @confirm="generate" />
      </div>
      <div v-else class="space-y-4">
        <p v-if="!newToken">
          No token. Nothing can connect to your account over MCP.
        </p>
        <UButton label="Generate token" :loading="isBusy" @click="generate" />
      </div>

      <AccessTokenSetup :token="newToken" />
    </template>
  </div>
</template>
