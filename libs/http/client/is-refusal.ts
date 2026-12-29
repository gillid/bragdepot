import { z } from 'zod';
import type { RefusalCode } from '../shared/refusal';

// A failed request holds the response body, which holds what the server refused with.
const failureSchema = z.object({
  data: z.object({ data: z.object({ code: z.string() }) }),
});

export function isRefusal(error: unknown, ...codes: RefusalCode[]) {
  const { data: failure } = failureSchema.safeParse(error);

  return codes.some((code) => code === failure?.data.data.code);
}
