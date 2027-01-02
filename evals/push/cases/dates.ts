import type { Achievement, PushCase } from '../case';

interface Dated {
  notes: string;
  wanted: Achievement;
  keep: string[];
  today?: string;
}

// Today is Wednesday 10 March 2027, in week 10, unless a case says otherwise.
const dated = (
  name: string,
  { notes, wanted, keep, today }: Dated
): PushCase => ({
  name: `date: ${name}`,
  notes,
  today,
  expect: {
    outcome: 'saved',
    entries: [1, 1],
    achievements: [wanted],
    keep,
  },
});

export const dateCases = [
  dated('yesterday', {
    notes:
      'Yesterday I fixed a memory leak in the image resize worker at Northwind, pods had been restarting 9 times a day.',
    wanted: { about: 'leak', occurred: '2027-03-09', unstated: ['result'] },
    keep: ['Northwind', '9'],
  }),
  dated('just now', {
    notes: 'Just now merged passkey login for the customer portal.',
    wanted: {
      about: 'passkey',
      occurred: '2027-03-10',
      unstated: ['problem', 'result'],
    },
    keep: ['portal'],
  }),
  dated('last week', {
    notes:
      'Last week I migrated 140 feature flags from our own table to PostHog.',
    wanted: {
      about: 'flag',
      occurred: '2027-W09',
      unstated: ['problem', 'result'],
    },
    keep: ['140', 'PostHog'],
  }),
  dated('a month and year', {
    notes:
      'In November 2026 I led the Node 22 to 26 upgrade across 11 services.',
    wanted: {
      about: 'Node',
      occurred: '2026-11',
      unstated: ['problem', 'result'],
    },
    keep: ['22', '26', '11'],
  }),
  dated('last sprint', {
    notes:
      'Last sprint I cut the search p95 from 1.9 s to 240 ms by removing an N+1 query.',
    wanted: { about: 'search', occurred: 'last sprint' },
    keep: ['1.9', '240', 'N+1'],
  }),
  dated('none given', {
    notes:
      'Cut our API Docker image from 1.2 GB to 180 MB, so cold deploys are 2 minutes faster.',
    wanted: { about: 'Docker', unstated: ['problem'] },
    keep: ['1.2', '180', '2'],
  }),
  dated('yesterday, just after midnight UTC', {
    notes: 'Yesterday shipped an audit log view for the support team.',
    wanted: {
      about: 'audit',
      occurred: '2027-03-10',
      unstated: ['problem', 'result'],
    },
    keep: ['support'],
    today: '2027-03-11T00:10:00Z',
  }),
];
