import posthogCli from './posthog.json';

const posthogToken = process.env.NUXT_PUBLIC_POSTHOG_PUBLIC_KEY ?? '';
const posthogApiKey = process.env.POSTHOG_PERSONAL_API_KEY;

if (!posthogToken && process.env.NODE_ENV !== 'production') {
  console.warn(
    'NUXT_PUBLIC_POSTHOG_PUBLIC_KEY variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once NUXT_PUBLIC_POSTHOG_PUBLIC_KEY is configured'
  );
}

// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  modules: ['@nuxt/ui', '@nuxt/eslint', '@posthog/nuxt'],
  css: ['~/assets/css/main.css'],
  runtimeConfig: {
    public: { environment: process.env.VERCEL_ENV ?? 'local' },
  },
  // Browser options are in app/utils/posthog-options.ts.
  posthogConfig: {
    publicKey: posthogToken,
    host: 'https://eu.i.posthog.com',
    serverConfig: {
      enableExceptionAutocapture: true,
      // Ties server errors to the visitor who triggered them.
      requestContext: true,
      flushAt: 1,
      flushInterval: 0,
    },
    sourcemaps: {
      enabled: Boolean(posthogApiKey),
      personalApiKey: posthogApiKey ?? '',
      projectId: String(posthogCli.projectId),
    },
  },
  // Also bundles icons named in .vue files, so none are fetched at runtime.
  icon: { clientBundle: { scan: true } },
  // New storage key so a mode saved before the UI went dark-only is ignored.
  colorMode: {
    preference: 'dark',
    fallback: 'dark',
    storageKey: 'bragdepot-color-mode',
  },
  fonts: {
    families: [
      { name: 'IBM Plex Mono', weights: [400, 700], styles: ['normal'] },
    ],
  },
  app: {
    head: {
      htmlAttrs: { lang: 'en' },
      link: [
        { rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' },
        {
          rel: 'icon',
          type: 'image/png',
          sizes: '96x96',
          href: '/favicon-96x96.png',
        },
        { rel: 'shortcut icon', href: '/favicon.ico' },
        {
          rel: 'apple-touch-icon',
          sizes: '180x180',
          href: '/apple-touch-icon.png',
        },
        { rel: 'manifest', href: '/site.webmanifest' },
      ],
      meta: [
        { name: 'theme-color', content: '#18191C' },
        { name: 'apple-mobile-web-app-title', content: 'BragDepot' },
      ],
    },
  },
  compatibilityDate: '2025-07-15',
  devtools: { enabled: true },
  typescript: {
    nodeTsConfig: {
      compilerOptions: { types: ['node'] },
      include: ['../e2e/**/*', '../scripts/**/*', '../*.config.ts'],
    },
  },
});
