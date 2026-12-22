import prettier from 'eslint-config-prettier';
import withNuxt from './.nuxt/eslint.config.mjs';

export default withNuxt(
  {
    files: ['app/**', 'server/**', 'shared/**'],
    rules: {
      // Libraries may depend on each other as long as the graph stays acyclic.
      'import/no-cycle': 'error',
      // Server code logs through the shared logger, not the console.
      'no-console': 'error',
    },
  },
  {
    files: ['app/**/*.vue'],
    rules: {
      'vue/component-api-style': ['error', ['script-setup']],
      'vue/block-lang': ['error', { script: { lang: 'ts' } }],
    },
  },
  prettier
);
