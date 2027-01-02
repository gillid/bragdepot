import { table } from '../harness/table';
import type { Target } from '../harness/targets';
import {
  costOf,
  flagged,
  isAnswered,
  median,
  passes,
  seconds,
  total,
  type Result,
} from './summary';

export interface Compared {
  target: Target;
  results: Result[];
}

// Case names start with their group, such as "date: yesterday".
const groupOf = ({ testCase }: Result) =>
  testCase.name.split(':')[0]?.split(' ')[0] ?? '';

const passed = (results: Result[]) =>
  `${total(results.map(passes))}/${total(results.map(({ runs }) => runs.length))}`;

function row({ target, results }: Compared) {
  const runs = results.flatMap(({ budgetMs, runs }) =>
    runs.map(({ run }) => ({ run, late: run.durationMs > budgetMs }))
  );
  const answered = runs.map(({ run }) => run).filter(isAnswered);
  const times = answered.map(({ durationMs }) => durationMs);
  const cost = total(answered.map(costOf));
  const figure = (value: () => string) => (answered.length ? value() : '-');
  const groups = Object.entries(Object.groupBy(results, groupOf));

  return {
    target: target.name,
    pass: passed(results),
    red: String(total(results.map(flagged))),
    ...Object.fromEntries(
      groups.map(([group, of = []]) => [group, passed(of)])
    ),
    failed: String(runs.filter(({ run }) => run.outcome === 'failed').length),
    late: String(runs.filter(({ late }) => late).length),
    'median s': figure(() => seconds(median(times))),
    'max s': figure(() => seconds(Math.max(...times))),
    '$ per 1000': figure(() => ((cost / answered.length) * 1000).toFixed(3)),
  };
}

function standing({ results }: Compared) {
  const runs = results.flatMap((result) => result.runs.map(({ run }) => run));
  const asked = runs.filter(({ calls }) => calls.length);
  const answered = asked.filter(isAnswered);

  return {
    // An unanswered run earns no red flag, so a mostly silent target goes last.
    silent: Number(answered.length * 2 < asked.length),
    redShare: total(results.map(flagged)) / (answered.length || 1),
    passes: total(results.map(passes)),
  };
}

// Red flags come before passes, as no score makes up for them.
function better(a: Compared, b: Compared) {
  const [first, second] = [standing(a), standing(b)];

  return (
    first.silent - second.silent ||
    first.redShare - second.redShare ||
    second.passes - first.passes
  );
}

// A target that `-t` left out has no results, and no columns to offer the table.
export const comparison = (compared: Compared[]) =>
  table(
    compared
      .filter(({ results }) => results.length)
      .toSorted(better)
      .map(row)
  );
