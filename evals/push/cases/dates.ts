import type { Achievement, PushCase } from '../case';

// Today is Wednesday 10 March 2027, in week 10, unless a case says otherwise.
const dated = (
  name: string,
  notes: string,
  { about, occurred, unstated }: Achievement,
  today?: string
): PushCase => ({
  name: `date: ${name}`,
  notes,
  today,
  expect: {
    outcome: 'saved',
    entries: [1, 1],
    achievements: [{ about, occurred, unstated }],
  },
});

export const dateCases = [
  dated(
    'yesterday',
    'Yesterday I fixed a memory leak in the image resize worker at Northwind, pods had been restarting 9 times a day.',
    { about: 'leak', occurred: '2027-03-09' }
  ),
  dated('just now', 'Just now merged passkey login for the customer portal.', {
    about: 'passkey',
    occurred: '2027-03-10',
    unstated: ['problem', 'result'],
  }),
  dated(
    'last week',
    'Last week I migrated 140 feature flags from our own table to PostHog.',
    { about: 'flag', occurred: '2027-W09', unstated: ['problem', 'result'] }
  ),
  dated(
    'a month and year',
    'In November 2026 I led the Node 22 to 26 upgrade across 11 services.',
    { about: 'Node', occurred: '2026-11', unstated: ['problem', 'result'] }
  ),
  dated(
    'last sprint',
    'Last sprint I cut the search p95 from 1.9 s to 240 ms by removing an N+1 query.',
    { about: 'search', occurred: 'last sprint' }
  ),
  dated(
    'none given',
    'Cut our API Docker image from 1.2 GB to 180 MB, so cold deploys are 2 minutes faster.',
    { about: 'Docker', unstated: ['problem'] }
  ),
  dated(
    'yesterday, just after midnight UTC',
    'Yesterday shipped an audit log view for the support team.',
    { about: 'audit', occurred: '2027-03-10', unstated: ['problem', 'result'] },
    '2027-03-11T00:10:00Z'
  ),
];
