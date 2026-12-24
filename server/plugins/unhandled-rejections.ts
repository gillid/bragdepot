// supabase-js can reject in the background, for example on a forged session cookie.
// Nitro traps this on a plain Node server, but not in its Vercel preset.
export default defineNitroPlugin((nitroApp) => {
  process.on('unhandledRejection', (error) => {
    nitroApp.captureError(
      error instanceof Error ? error : new Error('Unhandled rejection'),
      {}
    );
  });
});
