<script setup lang="ts">
import { useCurrentUser } from '#features/accounts/client/useCurrentUser';
import { readRememberedKey } from '#features/encryption-keys/client/remembered-key';
import KeyField from '#features/encryption-keys/client/KeyField.vue';
import { useEntries } from '#features/entries/client/useEntries';
import EntryList from './components/EntryList.vue';

definePageMeta({ middleware: 'auth', sidebar: true });
useHead({ title: 'Entries' });

const currentUser = useCurrentUser();
const { entries, load, findObstacle, update, remove } = useEntries();
const obstacle = ref<'no-key' | 'no-entries'>();
const typedKey = ref('');
const isBusy = ref(false);
// Unknown until mounted, since the server render has no session storage.
const isChecked = ref(false);

// Set when the form opened the list, taking the focused control with it.
const isUnlocked = ref(false);

const form = useTemplateRef('form');

async function unlock(key: string) {
  // Before loading, since the list mounts as soon as the entries arrive.
  isUnlocked.value = true;
  await open(key);
  await nextTick();
  // A pressed button was disabled meanwhile, which drops focus.
  if (!entries.value && document.activeElement === document.body) {
    form.value?.querySelector<HTMLElement>('input[type="password"]')?.focus();
  }
}

async function open(key: string) {
  isBusy.value = true;
  await load(key);
  isBusy.value = false;
}

onMounted(async () => {
  const remembered = readRememberedKey(currentUser.value?.id ?? '');
  if (remembered) await open(remembered);
  else obstacle.value = await findObstacle();
  isChecked.value = true;
});
</script>

<template>
  <div class="space-y-6">
    <h1 class="text-2xl">Entries</h1>

    <EntryList
      v-if="entries"
      :entries="entries"
      :is-focused="isUnlocked"
      :update="update"
      :remove="remove"
    />

    <p v-else-if="obstacle === 'no-key'" class="text-muted">
      No key is set up yet.
      <ULink to="/connect" class="underline">Set one up</ULink> and connect your
      agent.
    </p>
    <p v-else-if="obstacle === 'no-entries'" class="text-muted">
      No entries yet.
      <ULink to="/connect" class="underline">Connect your agent</ULink> and push
      one.
    </p>

    <form
      v-else-if="isChecked"
      ref="form"
      class="space-y-4"
      @submit.prevent="unlock(typedKey.trim())"
    >
      <p class="text-muted">Your entries are encrypted. Enter your key.</p>
      <KeyField v-model="typedKey" is-required />
      <UButton type="submit" label="Show entries" :loading="isBusy" />
    </form>

    <p v-else role="status" class="text-muted">Loading…</p>
  </div>
</template>
