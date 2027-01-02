import { table } from '../harness/table';
import type { Target } from '../harness/targets';
import { costOf, median, passes, seconds, total, type Result } from './summary';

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
  const asked = runs.filter(({ run }) => run.calls.length);
  const times = asked.map(({ run }) => run.durationMs);
  const cost = total(asked.map(({ run }) => costOf(run)));
  const groups = Object.entries(Object.groupBy(results, groupOf));

  return {
    target: target.name,
    pass: passed(results),
    ...Object.fromEntries(
      groups.map(([group, of = []]) => [group, passed(of)])
    ),
    failed: String(runs.filter(({ run }) => run.outcome === 'failed').length),
    late: String(runs.filter(({ late }) => late).length),
    'median s': seconds(median(times)),
    'max s': seconds(Math.max(0, ...times)),
    '$ per 1000': ((cost / (asked.length || 1)) * 1000).toFixed(3),
  };
}

const score = ({ results }: Compared) => total(results.map(passes));

export const comparison = (compared: Compared[]) =>
  table(compared.toSorted((a, b) => score(b) - score(a)).map(row));
