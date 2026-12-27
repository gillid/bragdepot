import { z } from 'zod';

// A tag only narrows among marked accounts, so it can never reach a real one.
export const testAccountBodySchema = z.object({ tag: z.uuid() });
