import { describe, expect, it } from 'vitest';
import { readBackupFile } from './read-backup-file';

const file = (text: string) => new File([text], 'backup.json');

describe('readBackupFile', () => {
  it('counts the entries of a backup', async () => {
    const read = await readBackupFile(
      file('{"format":"bragdepot-backup","entries":[{},{}]}')
    );

    expect(read).toMatchObject({ count: 2 });
  });

  it('refuses one too large to send', async () => {
    const entries = JSON.stringify([{ action: 'a'.repeat(4_000_000) }]);

    const read = await readBackupFile(
      file(`{"format":"bragdepot-backup","entries":${entries}}`)
    );

    expect(read).toEqual({ problem: 'Too large to restore.' });
  });

  it.each([
    'not json',
    'null',
    '[]',
    '{"entries":[]}',
    '{"format":"other","entries":[]}',
    '{"format":"bragdepot-backup","entries":{}}',
  ])('refuses %s', async (text) => {
    expect(await readBackupFile(file(text))).toEqual({
      problem: 'Not a BragDepot backup.',
    });
  });
});
