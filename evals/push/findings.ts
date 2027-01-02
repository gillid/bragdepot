export interface Findings {
  // What the model made up or dropped without a trace: none is acceptable.
  red: string[];
  // What the user sees and can put right, or what costs only time.
  soft: string[];
}
