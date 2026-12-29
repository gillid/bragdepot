import { describe, expect, it } from 'vitest';
import { findCycle, readUnitGraph } from './unit-graph';

const graph = (needs: Record<string, string[]>) =>
  new Map(
    Object.entries(needs).map(([unit, others]) => [unit, new Set(others)])
  );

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
    expect(units.get('features/entries')).toContain('features/usage');
    expect(units.get('features/usage')).toContain('features/refusals');
    expect(units.get('libs/db')).toContain('libs/env');
  });

  it('do not depend on each other in a cycle', () => {
    expect(findCycle(units)).toBeUndefined();
  });
});
