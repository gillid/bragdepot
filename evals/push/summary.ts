import { table } from '../harness/table';
import type { PushCase } from './case';
import type { PushRun } from './run-push';
import type { Score } from './score';

export interface Result {
  testCase: PushCase;
  budgetMs: number;
  runs: { run: PushRun; score: Score }[];
}

const unique = (values: string[]) => [...new Set(values)].join(', ');

export const total = (values: number[]) =>
  values.reduce((sum, value) => sum + value, 0);

export const seconds = (ms: number) => (ms / 1000).toFixed(1);

export function median(values: number[]) {
  const sorted = values.toSorted((a, b) => a - b);

  const middle = (sorted.length - 1) / 2;
  const below = sorted[Math.floor(middle)] ?? 0;
  const above = sorted[Math.ceil(middle)] ?? 0;

  return (below + above) / 2;
}

export const costOf = ({ calls }: PushRun) =>
  total(calls.map(({ costUsd = 0 }) => costUsd));

// Asked and answered: a failed call says nothing of speed or price.
export const isAnswered = ({ calls, outcome }: PushRun) =>
  calls.length > 0 && outcome !== 'failed';

export const passes = ({ runs }: Result) =>
  runs.filter(({ score }) => !score.red.length && !score.soft.length).length;

export const flagged = ({ runs }: Result) =>
  runs.filter(({ score }) => score.red.length).length;

function row(result: Result) {
  const { testCase, budgetMs, runs } = result;
  const times = runs
    .map(({ run }) => run)
    .filter(isAnswered)
    .map(({ durationMs }) => durationMs);
  const range = times.length
    ? `${seconds(median(times))}-${seconds(Math.max(...times))}`
    : '-';
  const sizes = runs.flatMap(({ score }) => score.sizeChange ?? []);
  const size = sizes.length
    ? `${Math.round((total(sizes) / sizes.length) * 100)}%`
    : '-';

  return {
    case: testCase.name,
    pass: `${passes(result)}/${runs.length}`,
    red: String(flagged(result) || '-'),
    outcome: unique(runs.map(({ run }) => run.outcome)),
    'time s': `${range} of ${budgetMs / 1000}`,
    size,
  };
}

function counted({ name }: PushCase, findings: string[]) {
  const counts = new Map<string, number>();
  for (const finding of findings) {
    counts.set(finding, (counts.get(finding) ?? 0) + 1);
  }

  return [...counts].map(
    ([finding, count]) => `${name}: ${finding} (${count}x)`
  );
}

const listed = (results: Result[], kind: 'red' | 'soft') =>
  results.flatMap(({ testCase, runs }) =>
    counted(
      testCase,
      runs.flatMap(({ score }) => score[kind])
    )
  );

export function summary(results: Result[]) {
  const runs = results.flatMap((result) => result.runs.map(({ run }) => run));
  const asked = runs.filter(({ calls }) => calls.length);
  const answered = runs.filter(isAnswered);
  const passed = total(results.map(passes));
  const cost = total(asked.map(costOf));
  const each = total(answered.map(costOf)) / (answered.length || 1);
  const typical = median(answered.map(({ durationMs }) => durationMs));

  const speed = answered.length
    ? ` Answered: $${each.toFixed(6)} each, median ${seconds(typical)} s.`
    : '';

  return [
    table(results.map(row)),
    '',
    'Red flags:',
    ...listed(results, 'red'),
    '',
    'Soft:',
    ...listed(results, 'soft'),
    '',
    `Passed ${passed} of ${runs.length} runs, ${total(results.map(flagged))} with red flags. Model calls: ${asked.length} (${asked.length - answered.length} failed), $${cost.toFixed(4)} in all.${speed}`,
  ].join('\n');
}
