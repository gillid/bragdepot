import type { EntryContent } from './content';

export interface Entry extends EntryContent {
  id: string;
  createdAt: string;
  editedAt?: string;
}
