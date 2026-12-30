<script setup lang="ts">
import { syncOtherTabs } from '#libs/tabs/client/sync-tabs';
import { useSessionApi } from '#features/accounts/client/useSessionApi';
import { useCurrentUser } from '#features/accounts/client/useCurrentUser';
import { isRefusal } from '#libs/http/client/is-refusal';

const currentUser = useCurrentUser();
const api = useSessionApi();
const toast = useToast();
const isOpen = ref(false);
const isDeleting = ref(false);

async function deleteAccount() {
  isDeleting.value = true;
  try {
    await api('/api/account', {
      method: 'DELETE',
      body: { userId: currentUser.value?.id },
    });
  } catch (error) {
    // Cleared by useSessionApi when the session has ended, and it has already moved on.
    if (currentUser.value) {
      const title = isRefusal(error, 'account_changed')
        ? 'You are now logged in to another account. Reload the page.'
        : 'Deletion failed. Try again.';
      toast.add({ title, color: 'error' });
    }
    return;
  } finally {
    isDeleting.value = false;
  }
  syncOtherTabs();
  isOpen.value = false;
  currentUser.value = null;
  await navigateTo('/');
  toast.add({ title: 'Account deleted ✓' });
}
</script>

<template>
  <section aria-labelledby="delete-account">
    <div class="h-1 hazard-stripe" />
    <div class="border border-t-0 border-default p-4">
      <h2 id="delete-account">Delete account</h2>
      <p class="mt-2 text-muted">
        Removes your account and your entries, at once. This cannot be undone. A
        hash of your GitHub id and your weekly push count are kept afterwards,
        to enforce limits and prevent abuse.
      </p>
      <UModal
        v-model:open="isOpen"
        title="Delete account?"
        description="Your account and your entries will be removed. This cannot be undone."
        :dismissible="!isDeleting"
        :close="!isDeleting"
        :ui="{ content: 'before:h-1 before:shrink-0 before:hazard-stripe' }"
      >
        <UButton
          label="Delete account"
          color="error"
          variant="outline"
          class="mt-4"
        />
        <template #footer="{ close }">
          <UButton
            label="Cancel"
            color="neutral"
            variant="outline"
            :disabled="isDeleting"
            @click="close"
          />
          <UButton
            label="Delete for good"
            color="error"
            variant="outline"
            :loading="isDeleting"
            @click="deleteAccount"
          />
        </template>
      </UModal>
    </div>
  </section>
</template>
