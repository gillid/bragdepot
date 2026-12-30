import { useCurrentUser } from '#features/accounts/client/useCurrentUser';

// Keeps the tabs of one browser on the same account.
export default defineNuxtPlugin(() => {
  const user = useCurrentUser();
  const channel = new BroadcastChannel('bragdepot:login');
  const shownId = () => user.value?.id ?? null;

  channel.onmessage = ({ data }) => {
    // Not location.reload(): this one cannot loop if two loads keep disagreeing.
    if (data !== shownId()) reloadNuxtApp();
  };
  watch(shownId, (id) => channel.postMessage(id), { immediate: true });
});
