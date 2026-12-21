// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  modules: ['@nuxt/ui', '@nuxt/eslint'],
  css: ['~/assets/css/main.css'],
  colorMode: { preference: 'dark', fallback: 'dark' },
  fonts: {
    families: [
      { name: 'IBM Plex Mono', weights: [400, 700], styles: ['normal'] },
    ],
  },
  compatibilityDate: '2025-07-15',
  devtools: { enabled: true },
  typescript: {
    nodeTsConfig: {
      compilerOptions: { types: ['node'] },
      include: ['../scripts/**/*', '../*.config.ts'],
    },
  },
});
