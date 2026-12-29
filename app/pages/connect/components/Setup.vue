<script setup lang="ts">
import Snippet from './Snippet.vue';
import { ENCRYPTION_KEY_HEADER } from '#libs/encryption/shared/key-header';

const props = defineProps<{
  token?: string;
  encryptionKey?: string;
  isPrimary: boolean;
}>();

const endpoint = `${useRequestURL().origin}/mcp`;

// Says what to connect to and leaves the how to the agent, which knows its own config.
const prompt = computed(
  () => `Add the BragDepot MCP server globally, or update it if it is already there. For a value in <angle brackets>, keep the one already configured, or ask me for it.

URL: ${endpoint}
Transport: Streamable HTTP
Header: Authorization: Bearer ${props.token ?? '<your-token>'}
Header: ${ENCRYPTION_KEY_HEADER}: ${props.encryptionKey ?? '<your-key>'}

Keep these headers out of any file that gets committed. Then call the ping tool to check the connection and the key, telling me first if you need a restart.`
);
</script>

<template>
  <div class="space-y-2">
    <Snippet label="Setup prompt" :text="prompt" :is-primary="isPrimary" />
    <p class="text-sm text-muted">
      Paste it into your agent. The token and key end up in its transcript. The
      MCP client has to send headers: URL-only and OAuth clients cannot connect
      yet.
    </p>
  </div>
</template>
