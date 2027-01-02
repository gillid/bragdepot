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
      ? 'Nothing saved: no action stated. Push again, saying what was done.'
      : 'Nothing to save: no achievement in the notes.';
  }

  const lines = [`Saved ✓ ${saved.length} new.`, ...saved.map(line)];
  if (saved.some(({ lacks }) => lacks.length)) {
    // Pushing only adds, so a second push would make a duplicate.
    lines.push('Fill gaps on the Entries page.');
  }
  if (actionless) {
    lines.push(
      `${actionless} not saved: no action stated. Push only what was left out, saying what was done.`
    );
  }

  return lines.join('\n');
}
