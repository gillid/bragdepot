import { globSync } from 'glob';
import { readFileSync } from 'node:fs';
import { posix } from 'node:path';
import ts from 'typescript';

// A unit is one feature or one lib, such as `features/entries`.
export type UnitGraph = Map<string, Set<string>>;

const UNIT = /^(features|libs)\/[^/]+/;
const ALIASED = /^#(features|libs)\//;
const FROM_ROOT = /^(~~|@@)\//;

function unitOf(specifier: string, importer: string) {
  const path = specifier.startsWith('.')
    ? posix.join(posix.dirname(importer), specifier)
    : specifier.replace(ALIASED, '$1/').replace(FROM_ROOT, '');

  return UNIT.exec(path)?.[0];
}

// The units a file imports from, other than its own.
export function neededUnits(file: string, text: string) {
  // Only the scripts of a component import anything.
  const code = file.endsWith('.vue')
    ? Array.from(
        text.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g),
        ([, script]) => script
      ).join('\n')
    : text;
  const own = UNIT.exec(file)?.[0];

  return ts
    .preProcessFile(code, true, true)
    .importedFiles.flatMap(({ fileName }) => {
      const unit = unitOf(fileName, file);

      return unit && unit !== own ? [unit] : [];
    });
}

export function readUnitGraph(): UnitGraph {
  const graph: UnitGraph = new Map();
  for (const file of globSync('{features,libs}/**/*.{ts,vue}', {
    posix: true,
  })) {
    const unit = UNIT.exec(file)?.[0];
    if (!unit) continue;

    const needs = graph.get(unit) ?? new Set();
    graph.set(unit, needs);
    for (const other of neededUnits(file, readFileSync(file, 'utf8'))) {
      needs.add(other);
    }
  }

  return graph;
}

// The units of one cycle, the first repeated at the end.
export function findCycle(graph: UnitGraph) {
  const done = new Set<string>();

  function visit(unit: string, path: string[]): string[] | undefined {
    if (path.includes(unit)) return [...path.slice(path.indexOf(unit)), unit];
    if (done.has(unit)) return undefined;
    for (const next of graph.get(unit) ?? []) {
      const cycle = visit(next, [...path, unit]);
      if (cycle) return cycle;
    }
    done.add(unit);

    return undefined;
  }

  for (const unit of graph.keys()) {
    const cycle = visit(unit, []);
    if (cycle) return cycle;
  }

  return undefined;
}
