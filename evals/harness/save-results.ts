import { mkdirSync, writeFileSync } from 'node:fs';

const FOLDER = 'evals/results';

// Git-ignored: kept to read what a model wrote, and later for inputs that are never committed.
export function saveResults(name: string, results: unknown) {
  mkdirSync(FOLDER, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const path = `${FOLDER}/${name}-${stamp}.json`;
  writeFileSync(path, JSON.stringify(results, null, 2));

  return path;
}
