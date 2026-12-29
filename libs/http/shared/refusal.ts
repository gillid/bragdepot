declare const registry: unique symbol;

// Each feature adds the codes it refuses with, in its shared/refusal-codes.d.ts.
export interface RefusalCodes {
  [registry]?: never;
}

export type RefusalCode = Extract<keyof RefusalCodes, string>;

export interface RefusalBody {
  code: RefusalCode;
  message: string;
}
