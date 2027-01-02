export interface Achievement {
  // Words that pick out its entry among those written.
  about: string;
  // As the notes date it: a day, week or month, else the words to keep. Left out: no date.
  occurred?: string;
  // Fields the notes say nothing about, so that writing them is padding.
  unstated?: ('problem' | 'result')[];
}

export interface Saved {
  outcome: 'saved';
  // The fewest and the most entries that are right.
  entries: [number, number];
  achievements?: Achievement[];
  // Names and numbers that have to survive.
  keep?: string[];
  // What would be made up, or taken from the wrong statement.
  never?: string[];
  // Two sides of a contradiction the notes leave open: neither is wanted, one alone is worse.
  unresolved?: string[];
  // Words that may stand as a date, as pulling can place them beside other entries.
  dates?: string[];
}

export interface PushCase {
  name: string;
  notes: string;
  // When the push happens, for relative dates.
  today?: string;
  // Skips the notes limit, to learn whether it could be raised.
  beyondLimit?: boolean;
  expect: Saved | { outcome: 'nothing' } | { outcome: 'refused' };
}
