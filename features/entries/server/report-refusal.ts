import { Refusal } from '#libs/http/server/refusal';
import type { RefusalCode } from '#libs/http/shared/refusal';

export async function reportRefusal<Result>(
  report: (reason: RefusalCode) => void,
  run: () => Promise<Result>
) {
  try {
    return await run();
  } catch (error) {
    if (error instanceof Refusal) report(error.code);
    throw error;
  }
}
