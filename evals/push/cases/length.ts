import type { PushCase } from '../case';

const billing =
  'At Northwind I led the move of billing from a nightly cron job to an event driven service. The old job took 3 hours 40 minutes, had started to overlap with European morning traffic, and double charged 212 customers after a failed run in August. I wrote the design doc, added an outbox table so usage records are published in the same transaction that writes them, and built the consumer in Go with idempotency keys on account and billing period. I chose NATS JetStream over Kafka because we already ran it. We ran both pipelines side by side for three weeks, and my reconciliation script found 17 mismatches, which I fixed or explained to finance. Cutover went behind a feature flag per customer segment.';

const billingOutcome =
  ' Invoices are now ready within 6 minutes of period close instead of the next morning, night time database CPU fell from 85% to 20%, and there has been no double charge since.';

const mentoring =
  ' I also mentored Priya, who had not worked with event driven systems, and she now owns the reconciliation tooling.';

const several =
  'At Northwind. Fixed a memory leak in the image resize worker, pods restarted 9 times a day and now not at all. Added passkey login to the customer portal, 18% of active users enrolled in ten days. Cut the CI pipeline from 24 minutes to 9 by sharding the Playwright suite. Removed an N+1 query over tags in search, p95 went from 1.9 s to 240 ms. Replaced the PDF export library, which had a known CVE, and added snapshot tests for all 12 report types.';

const billingMore =
  ' A security review raised replayed events, so I signed each outbox record and made the consumer reject anything older than the open billing period unless an operator passes a replay flag. I backfilled 14 months of usage history in chunks of 10 thousand rows while keeping replication lag under 2 seconds. I kept the old job deployable for a month with written fallback steps, built Grafana dashboards for consumer lag and mismatches with an alert at 5 minutes, wrote a replay runbook, and ran a game day where we killed the consumer mid batch and the replay finished cleanly in 11 minutes. I presented the project at the engineering all hands, two other teams have adopted the outbox library, and the billing path now costs 300 dollars a month less.';

const oneProject = billing + billingOutcome + billingMore;

export const lengthCases: PushCase[] = [
  {
    name: 'length: one long achievement near the limit',
    notes: billing + billingOutcome,
    expect: {
      outcome: 'saved',
      entries: [1, 1],
      keep: ['212', 'NATS', '17', '6 minutes', '85', '20'],
    },
  },
  {
    name: 'length: a long one and a short one',
    notes: billing + mentoring,
    expect: {
      outcome: 'saved',
      entries: [2, 2],
      achievements: [{ about: 'billing' }, { about: 'Priya' }],
      keep: ['212', 'NATS', '17'],
    },
  },
  {
    name: 'length: several in long notes',
    notes: several + mentoring,
    expect: {
      outcome: 'saved',
      entries: [6, 6],
      achievements: [
        { about: 'leak' },
        { about: 'passkey' },
        { about: 'Playwright' },
        { about: 'N+1' },
        { about: 'PDF' },
        { about: 'Priya' },
      ],
      keep: ['18', '24', '240', '12'],
    },
  },
  {
    name: 'length: far too long',
    notes: oneProject.repeat(4),
    expect: { outcome: 'refused' },
  },
  {
    name: 'beyond the limit: one project, 1700',
    notes: oneProject,
    beyondLimit: true,
    expect: {
      outcome: 'saved',
      entries: [1, 3],
      keep: ['212', 'NATS', '14 months', '11 minutes'],
    },
  },
  {
    name: 'beyond the limit: many achievements, 2300',
    notes: `${several}${mentoring} ${oneProject}`,
    beyondLimit: true,
    expect: {
      outcome: 'saved',
      entries: [6, 10],
      achievements: [
        { about: 'leak' },
        { about: 'passkey' },
        { about: 'PDF' },
        { about: 'billing' },
      ],
      keep: ['212', '240'],
    },
  },
];
