type EntryField = 'action' | 'problem' | 'result' | 'occurred';

// What happens only in the page. Never what was typed or what an entry says.
export interface BrowserEvents {
  entries_searched: { found: number };
  entries_filtered: {
    filter: 'all' | Exclude<EntryField, 'action'>;
    found: number;
  };
  entries_filter_cleared: Record<string, never>;
  entries_paged: { page: number };
  entry_editor_opened: { from: 'button' | 'badge'; field: EntryField };
  // Saving without a change counts as cancelling.
  entry_edit_cancelled: { from: 'save' | 'dismissal' };
  entry_deletion_asked: Record<string, never>;
  entry_deletion_cancelled: Record<string, never>;
}
