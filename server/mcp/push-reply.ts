interface Saved {
  title: string;
  lacks: string[];
}

function line({ title, lacks }: Saved) {
  const name = title.replace(/[.\s]+$/, '');
  const gaps = lacks.length ? ` Lacks: ${lacks.join(', ')}.` : '';

  return `- ${name}.${gaps}`;
}

export function pushReply(saved: Saved[]) {
  if (saved.length === 0) {
    return 'Nothing to save: no achievement in the notes.';
  }

  return [`Saved ✓ ${saved.length} new.`, ...saved.map(line)].join('\n');
}
