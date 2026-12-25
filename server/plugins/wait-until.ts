import { waitUntil } from '@vercel/functions';

// Nitro's Vercel entry passes none, so `event.waitUntil` would not keep the function alive.
export default defineNitroPlugin((nitroApp) => {
  nitroApp.hooks.hook('request', (event) => {
    event.context.waitUntil = waitUntil;
  });
});
