import { z } from 'zod';

// Read strictly: a mistyped count would run nothing and still pass.
export const readCount = (value: string | undefined, fallback: number) =>
  z.coerce
    .number()
    .int()
    .positive()
    .default(fallback)
    .parse(value || undefined);
