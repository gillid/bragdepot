import tsParser from '@typescript-eslint/parser';
import prettier from 'eslint-config-prettier';
import { createNodeResolver } from 'eslint-plugin-import-x';
import { existsSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import vueParser from 'vue-eslint-parser';
import withNuxt from './.nuxt/eslint.config.mjs';

const path = (to: string) => fileURLToPath(new URL(to, import.meta.url));

const ALIASES = {
  '#features': [path('features')],
  '#libs': [path('libs')],
  '#shared': [path('shared')],
  '#server': [path('server')],
  '~~': [path('.')],
  '@@': [path('.')],
  '~': [path('app')],
  '@': [path('app')],
};

// The only dependencies between features; see docs/system-design.md.
const FEATURE_DEPENDENCIES: Record<string, string[] | undefined> = {
  accounts: [],
  refusals: [],
  usage: ['refusals'],
  'access-tokens': ['accounts'],
  'encryption-keys': ['accounts', 'refusals'],
  entries: ['encryption-keys', 'usage', 'refusals'],
  'test-accounts': [
    'accounts',
    'access-tokens',
    'encryption-keys',
    'usage',
  ],
};

// Read from disk, so that a feature missing from the table may import none.
const features = existsSync(path('features'))
  ? readdirSync(path('features'))
  : [];

const units = ['./features/*', './libs/*'];
const inUnits = (files: string) => units.map((unit) => `${unit}/${files}`);
const serverCode = ['./server/**/*', ...inUnits('server/**/*')];
const clientCode = ['./app/**/*', ...inUnits('client/**/*')];
// Whatever is outside `client/` and `server/` is held to the rules of shared code.
const sharedCode = [
  './shared/**/*',
  // Not `*`: after a Windows backslash the plugin would not see a glob.
  ...inUnits('*.*'),
  ...inUnits('!(client|server)/**/*'),
];

const zones = [
  {
    target: './libs',
    from: ['./features', './app', './server'],
    message: 'Libs know no business rules.',
  },
  {
    target: './features',
    from: ['./app', './server'],
    message: 'Features do not depend on entry points.',
  },
  ...features.map((feature) => ({
    target: `./features/${feature}`,
    from: './features',
    except: [feature, ...(FEATURE_DEPENDENCIES[feature] ?? [])].map(
      (name) => `./${name}`
    ),
    message: 'Not a listed feature dependency.',
  })),
  {
    target: [...clientCode, ...sharedCode],
    from: serverCode,
    message: 'Server code stays on the server.',
  },
  {
    target: [...serverCode, ...sharedCode],
    from: clientCode,
    message: 'Client code stays in the browser.',
  },
];

export default withNuxt(
  {
    files: ['app/**', 'features/**', 'libs/**', 'server/**', 'shared/**'],
    settings: {
      'import-x/extensions': ['.ts', '.vue', '.js', '.mjs'],
      'import-x/parsers-next': [
        { parser: tsParser, extensions: ['.ts'] },
        { parser: vueParser, extensions: ['.vue'] },
      ],
      'import-x/resolver-next': [
        createNodeResolver({
          alias: ALIASES,
          extensions: ['.ts', '.vue', '.js', '.mjs', '.json'],
        }),
      ],
    },
    rules: {
      // Libraries may depend on each other as long as the graph stays acyclic.
      'import/no-cycle': 'error',
      'import/no-restricted-paths': [
        'error',
        { basePath: path('.'), zones },
      ],
      // Server code logs through the shared logger, not the console.
      'no-console': 'error',
    },
  },
  {
    files: ['app/**/*.vue', 'features/**/*.vue', 'libs/**/*.vue'],
    rules: {
      'vue/component-api-style': ['error', ['script-setup']],
      'vue/block-lang': ['error', { script: { lang: 'ts' } }],
    },
  },
  prettier
);
