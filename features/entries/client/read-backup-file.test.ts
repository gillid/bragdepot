import { describe, expect, it } from 'vitest';
import { readBackupFile } from './read-backup-file';

const file = (text: string) => new File([text], 'backup.json');

describe('readBackupFile', () => {
  it('counts the entries of a backup', async () => {
    const read = await readBackupFile(
      file('{"format":"bragdepot-backup","entries":[{},{}]}')
    );

    expect(read?.count).toBe(2);
  });

  it.each([
    'not json',
    'null',
    '[]',
    '{"entries":[]}',
    '{"format":"other","entries":[]}',
    '{"format":"bragdepot-backup","entries":{}}',
  ])('refuses %s', async (text) => {
    expect(await readBackupFile(file(text))).toBeUndefined();
  });
});
