import { fileURLToPath } from 'node:url';

const path = (to: string) => fileURLToPath(new URL(to, import.meta.url));

// For Nuxt, Vitest and lint, which silently skips an import it cannot resolve.
export const aliases = {
  '#features': path('./features'),
  '#libs': path('./libs'),
};
