// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  modules: ['@nuxt/ui', '@nuxt/eslint'],
  css: ['~/assets/css/main.css'],
  compatibilityDate: '2025-07-15',
  devtools: { enabled: true },
  typescript: {
    nodeTsConfig: {
      compilerOptions: { types: ['node'] },
      include: ['../scripts/**/*', '../*.config.ts'],
    },
  },
});
