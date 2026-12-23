import { z } from 'zod';
import { scrubProperties } from '#shared/analytics/scrub';

const flagsBody = z.looseObject({
  person_properties: z.record(z.string(), z.unknown()).optional(),
});

// Flag requests skip `before_send`; anything but plain JSON throws, unforwarded.
export function scrubFlagsBody(body: string) {
  const parsed = flagsBody.parse(JSON.parse(body));
  return JSON.stringify({
    ...parsed,
    person_properties:
      parsed.person_properties && scrubProperties(parsed.person_properties),
  });
}
