<script setup lang="ts">
const props = defineProps<{ token?: string }>();

const endpoint = `${useRequestURL().origin}/mcp`;

// Says what to connect to and leaves the how to the agent, which knows its own config.
const prompt = computed(
  () => `Add the BragDepot MCP server globally.

URL: ${endpoint}
Transport: Streamable HTTP
Header: Authorization: Bearer ${props.token ?? '<your-token>'}

Keep the token out of any file that gets committed. Then call the ping tool to check the connection, telling me first if you need a restart.`
);
</script>

<template>
  <section aria-labelledby="connect-agent" class="space-y-4">
    <h2 id="connect-agent">Connect your agent</h2>
    <p class="text-muted">
      Paste this prompt into your agent. Its MCP client has to be able to send a
      header: ones that accept only a URL or sign in with OAuth cannot connect
      yet.
    </p>
    <p v-if="!token" class="text-muted">
      Replace &lt;your-token&gt; with your token. Right after you generate or
      rotate one, it is filled in for you.
    </p>
    <AccessTokenSnippet
      label="Setup prompt"
      :text="prompt"
      :is-primary="Boolean(token)"
    />
  </section>
</template>
