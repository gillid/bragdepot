// A forged cookie makes supabase-js reject in the background, which Nitro's Vercel preset does not trap.
export default defineNitroPlugin((nitroApp) => {
  process.on('unhandledRejection', (error) => {
    nitroApp.captureError(
      error instanceof Error ? error : new Error('Unhandled rejection'),
      {}
    );
  });
});
