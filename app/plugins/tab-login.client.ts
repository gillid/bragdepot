import { useCurrentUser } from '#features/accounts/client/useCurrentUser';
import { useIsUserUnknown } from '#features/accounts/client/useIsUserUnknown';

// Keeps the tabs of one browser on the same account.
export default defineNuxtPlugin(() => {
  const user = useCurrentUser();
  const channel = new BroadcastChannel('bragdepot:login');
  const shownId = () => user.value?.id ?? null;
  const announce = () => channel.postMessage(shownId());

  channel.onmessage = ({ data }) => {
    if (data !== shownId()) window.location.reload();
  };
  watch(shownId, announce);
  // A failed check must not pass for a logout and cost other tabs their work.
  if (!useIsUserUnknown().value) announce();
});
