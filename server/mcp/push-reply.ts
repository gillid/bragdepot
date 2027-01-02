interface Saved {
  title: string;
  lacks: string[];
}

function line({ title, lacks }: Saved) {
  const name = title.replace(/[.\s]+$/, '');
  const gaps = lacks.length ? ` Lacks: ${lacks.join(', ')}.` : '';

  return `- ${name}.${gaps}`;
}

export function pushReply(saved: Saved[], actionless: number) {
  if (saved.length === 0) {
    return actionless
      ? 'Nothing saved: no action stated.'
      : 'Nothing to save: no achievement in the notes.';
  }

  const lines = [`Saved ✓ ${saved.length} new.`, ...saved.map(line)];
  if (actionless) lines.push(`${actionless} not saved: no action stated.`);
  if (saved.some(({ lacks }) => lacks.length)) {
    // Pushing only adds, so a second push would make a duplicate.
    lines.push('Fill gaps on the Entries page.');
  }

  return lines.join('\n');
}
