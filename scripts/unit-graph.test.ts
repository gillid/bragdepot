import { describe, expect, it } from 'vitest';
import { findCycle, neededUnits, readUnitGraph } from './unit-graph';

const graph = (needs: Record<string, string[]>) =>
  new Map(
    Object.entries(needs).map(([unit, others]) => [unit, new Set(others)])
  );

describe('neededUnits', () => {
  it.each([
    ['an alias', "import { a } from '#libs/db/server/a';"],
    ['a relative path', "import { a } from '../../../libs/db/server/a';"],
    ['the root alias', "import { a } from '~~/libs/db/server/a';"],
    ['the other root alias', "import type { A } from '@@/libs/db/server/a';"],
    ['a re-export', "export { a } from '#libs/db/server/a';"],
    ['a re-export of all', "export * from '#libs/db/server/a';"],
    ['a namespace re-export', "export * as a from '#libs/db/server/a';"],
    ['an imported type', "type A = import('#libs/db/server/a').A;"],
    ['a dynamic import', "await import('#libs/db/server/a');"],
  ])('sees another unit reached by %s', (_form, code) => {
    expect(neededUnits('features/entries/server/x.ts', code)).toEqual([
      'libs/db',
    ]);
  });

  it('reads the scripts of a component', () => {
    const component = [
      '<script setup lang="ts">',
      "import { a } from '#features/accounts/client/a';",
      '</script>',
      "<template><p>Text that says import from '#libs/db'</p></template>",
    ].join('\n');

    expect(neededUnits('features/entries/client/X.vue', component)).toEqual([
      'features/accounts',
    ]);
  });

  it('leaves out its own unit and packages', () => {
    const code = "import './b';\nimport { z } from 'zod';";

    expect(neededUnits('features/entries/server/x.ts', code)).toEqual([]);
  });
});

describe('findCycle', () => {
  it('names the units of a cycle', () => {
    expect(findCycle(graph({ a: ['b'], b: ['c'], c: ['b'] }))).toEqual([
      'b',
      'c',
      'b',
    ]);
  });

  it('accepts two ways to the same unit', () => {
    expect(
      findCycle(graph({ a: ['b', 'c'], b: ['d'], c: ['d'], d: [] }))
    ).toBeUndefined();
  });
});

describe('features and libs', () => {
  const units = readUnitGraph();

  // Without it, a reader that found no imports would pass the test below.
  it('are read with what they import', () => {
    const needs = Array.from(units, ([unit, others]) =>
      Array.from(others, (other) => `${unit} ${other}`)
    ).flat();

    expect(needs).toContainEqual(
      expect.stringMatching(/^features\S+ features\//)
    );
    expect(needs).toContainEqual(expect.stringMatching(/^libs\S+ libs\//));
  });

  it('do not depend on each other in a cycle', () => {
    expect(findCycle(units)).toBeUndefined();
  });
});
