// One channel per tab: a tab never hears what it posts on its own, so it does not reload itself.
let channel: BroadcastChannel | undefined;
const open = () => (channel ??= new BroadcastChannel('bragdepot:sync-tabs'));

export function syncOtherTabs() {
  open().postMessage(null);
}

export function onSyncTabs(listener: () => void) {
  open().onmessage = listener;
}
