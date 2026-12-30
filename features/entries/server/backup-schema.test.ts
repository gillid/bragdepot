import { describe, expect, it } from 'vitest';
import { backupSchema } from './backup-schema';

const entry = {
  action: 'Fixed a timeout',
  createdAt: '2026-03-01T12:00:00+02:00',
};
const backup = {
  format: 'bragdepot-backup',
  version: 1,
  exportedAt: '2026-03-02T10:00:00.000Z',
  entries: [entry],
};

describe('backupSchema', () => {
  it('takes a backup, with any time offset', () => {
    expect(backupSchema.parse(backup)).toEqual(backup);
  });

  it.each([
    ['another format', { ...backup, format: 'other' }],
    ['another version', { ...backup, version: 2 }],
    [
      'an entry without action',
      { ...backup, entries: [{ createdAt: entry.createdAt }] },
    ],
    ['an entry without date', { ...backup, entries: [{ action: 'No' }] }],
    [
      'an empty optional field',
      { ...backup, entries: [{ ...entry, problem: '' }] },
    ],
  ])('refuses %s', (_, value) => {
    expect(backupSchema.safeParse(value).success).toBe(false);
  });
});
