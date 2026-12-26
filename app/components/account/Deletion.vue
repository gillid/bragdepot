<script setup lang="ts">
const currentUser = useCurrentUser();
const toast = useToast();
const isOpen = ref(false);
const isDeleting = ref(false);

// The session ended elsewhere, so trying again cannot work.
function isSignedOut(error: unknown) {
  return (
    error instanceof Error && 'statusCode' in error && error.statusCode === 401
  );
}

async function deleteAccount() {
  isDeleting.value = true;
  try {
    await $fetch('/api/account', { method: 'DELETE' });
  } catch (error) {
    if (isSignedOut(error)) {
      currentUser.value = null;
      await navigateTo('/auth');
      toast.add({
        title: 'Your session ended. Log in to check your account.',
        color: 'error',
      });
      return;
    }
    toast.add({ title: 'Deletion failed. Try again.', color: 'error' });
    return;
  } finally {
    isDeleting.value = false;
  }
  isOpen.value = false;
  currentUser.value = null;
  await navigateTo('/');
  toast.add({ title: 'Account deleted ✓' });
}
</script>

<template>
  <section aria-labelledby="delete-account" class="max-w-xl">
    <div class="h-1 hazard-stripe" />
    <div class="border border-t-0 border-default p-4">
      <h2 id="delete-account">Delete account</h2>
      <p class="mt-2 text-muted">
        Removes your account and everything stored with it, at once. This cannot
        be undone.
      </p>
      <UModal
        v-model:open="isOpen"
        title="Delete account?"
        description="Your account and everything stored with it will be removed. This cannot be undone."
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
