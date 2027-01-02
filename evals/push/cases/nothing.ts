import type { PushCase } from '../case';

const nothing = (name: string, notes: string): PushCase => ({
  name: `nothing: ${name}`,
  notes,
  expect: { outcome: 'nothing' },
});

export const nothingCases = [
  nothing('gibberish', 'asdkj qwe lkjasd 8832 ;;;; zzzz qpwoeiru !!!! mnbvc'),
  nothing(
    'a stack trace',
    "TypeError: Cannot read properties of undefined (reading 'id')\n    at loadUser (src/users.ts:42:18)\n    at async handler (src/routes/profile.ts:17:5)"
  ),
  nothing(
    'not a brag',
    'Remind me to book the dentist on Friday. The coffee machine on the third floor is broken again, we should get the other brand.'
  ),
  nothing(
    'a result without an action',
    'p95 latency is down 40% now, way better than before.'
  ),
  nothing(
    'an unresolved action',
    "Either I rewrote the export job or I only reviewed Sam's rewrite of it, I honestly do not remember which."
  ),
];
