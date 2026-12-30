import { onSyncTabs } from '#libs/tabs/client/sync-tabs';

export default defineNuxtPlugin(() => {
  onSyncTabs(() => window.location.reload());
});
