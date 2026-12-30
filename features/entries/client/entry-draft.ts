import type { EntryContent } from '../shared/content';

export interface EntryDraft {
  action: string;
  problem: string;
  result: string;
  occurred: string;
}

export function draftOf({
  action,
  problem = '',
  result = '',
  occurred = '',
}: EntryContent): EntryDraft {
  return { action, problem, result, occurred };
}

// A blank field is one the entry lacks.
export function contentOf(draft: EntryDraft): EntryContent {
  return {
    action: draft.action.trim(),
    problem: draft.problem.trim() || undefined,
    result: draft.result.trim() || undefined,
    occurred: draft.occurred.trim() || undefined,
  };
}
