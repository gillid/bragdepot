import tsParser from '@typescript-eslint/parser';
import prettier from 'eslint-config-prettier';
import { createNodeResolver } from 'eslint-plugin-import-x';
import { existsSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import vueParser from 'vue-eslint-parser';
import { aliases } from './aliases.config';
import withNuxt from './.nuxt/eslint.config.mjs';

const path = (to: string) => fileURLToPath(new URL(to, import.meta.url));

const ALIASES = {
  '#features': [aliases['#features']],
  '#libs': [aliases['#libs']],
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

const side = (name: string) => [
  `./features/*/${name}/**/*`,
  `./libs/*/${name}/**/*`,
];
const serverCode = ['./server/**/*', ...side('server')];
const clientCode = ['./app/**/*', ...side('client')];
const sharedCode = side('shared');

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
    files: ['app/**', 'features/**', 'libs/**', 'server/**'],
    settings: {
      'import-x/extensions': ['.ts', '.vue', '.js', '.mjs'],
      'import-x/parsers-next': [
        { parser: tsParser, extensions: ['.ts'] },
        { parser: vueParser, extensions: ['.vue'] },
      ],
      'import-x/resolver-next': [
        createNodeResolver({
          alias: ALIASES,
          extensions: ['.ts', '.d.ts', '.vue', '.js', '.mjs', '.json'],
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
    // Boundaries and type checks only know these folders, so nothing may sit outside them.
    files: ['features/**', 'libs/**'],
    ignores: ['{features,libs}/*/{client,server,shared}/**'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector: 'Program',
          message: 'Move this into client/, server/ or shared/.',
        },
      ],
    },
  },
  {
    // Nuxt would auto-import from it, past every boundary.
    files: ['shared/**'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector: 'Program',
          message: 'Move this into the shared/ folder of a feature or lib.',
        },
      ],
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
