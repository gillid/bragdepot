import { aliases } from './aliases.config';
import posthogCli from './posthog.json';

const posthogToken = process.env.NUXT_PUBLIC_POSTHOG_PUBLIC_KEY ?? '';
const posthogApiKey = process.env.POSTHOG_PERSONAL_API_KEY;

// Nuxt type-checks only its own folders, so those of features and libs are added.
const sources = (side: string, files = '*') => [
  `../features/*/${side}/**/${files}`,
  `../libs/*/${side}/**/${files}`,
];
// Declarations there extend types that app and server code use.
const sharedDeclarations = sources('shared', '*.d.ts');

// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  modules: ['@nuxt/ui', '@nuxt/eslint', '@posthog/nuxt'],
  css: ['~/assets/css/main.css'],
  // Only .vue files, so that a helper beside a component is not registered as one.
  components: [{ path: '~/components', extensions: ['vue'] }],
  alias: aliases,
  runtimeConfig: {
    public: { environment: process.env.VERCEL_ENV ?? 'local' },
  },
  // Browser options are in libs/analytics/client/posthog-options.ts.
  posthogConfig: {
    publicKey: posthogToken,
    host: 'https://eu.i.posthog.com',
    sourcemaps: {
      enabled: Boolean(posthogApiKey),
      personalApiKey: posthogApiKey ?? '',
      projectId: String(posthogCli.projectId),
    },
  },
  // The entry chunk passes Vite's 500 kB default; 1000 leaves room to grow.
  vite: { build: { chunkSizeWarningLimit: 1000 } },
  // Also bundles icons named in .vue and .ts files, so none are fetched at runtime.
  icon: { clientBundle: { scan: { globInclude: ['**/*.{vue,ts}'] } } },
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
      titleTemplate: '%s · BragDepot',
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
  // Components of one page sit next to it. One pattern, as the dev watcher ORs a list and ignores a negation.
  pages: { pattern: '*(@(!(components)|components+([^/]))/)*.vue' },
  typescript: {
    tsConfig: { include: [...sources('client'), ...sharedDeclarations] },
    sharedTsConfig: { include: sources('shared') },
    nodeTsConfig: {
      compilerOptions: { types: ['node'] },
      include: ['../e2e/**/*', '../scripts/**/*', '../*.config.ts'],
    },
  },
  nitro: {
    typescript: {
      // Evals run server code, so they are checked as it is.
      tsConfig: {
        include: [
          ...sources('server'),
          ...sharedDeclarations,
          '../evals/**/*',
        ],
      },
    },
  },
});
