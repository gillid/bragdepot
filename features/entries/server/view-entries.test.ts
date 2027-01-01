import type { H3Event } from 'h3';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { track } from '#libs/analytics/server/track';
import { Refusal } from '#libs/http/server/refusal';
import { pullEntries } from './pull';
import { viewEntries } from './view-entries';

vi.mock('#libs/analytics/server/track', () => ({ track: vi.fn() }));
vi.mock('./pull', () => ({ pullEntries: vi.fn() }));

const userId = '0b6f6a3e-9f0e-4a55-8d55-3f6f0a1c2b11';
const entry = {
  id: '2d8f6a3e-9f0e-4a55-8d55-3f6f0a1c2b33',
  action: 'Fixed a timeout',
  createdAt: '2026-03-01T10:00:00.000Z',
};
// The collaborators that read the event are mocked.
const event = {} as H3Event;

beforeEach(() => vi.resetAllMocks());

describe('viewEntries', () => {
  it('gives the entries, and counts them without their content', async () => {
    vi.mocked(pullEntries).mockResolvedValue([entry]);

    expect(await viewEntries(event, userId, 'key')).toEqual([entry]);
    expect(track).toHaveBeenCalledExactlyOnceWith(
      event,
      'entries_viewed',
      { entries: 1 },
      userId
    );
  });

  it('reports why a view was refused', async () => {
    vi.mocked(pullEntries).mockRejectedValue(
      new Refusal('wrong_key', 'Wrong key.', 403)
    );

    await expect(viewEntries(event, userId, 'key')).rejects.toMatchObject({
      code: 'wrong_key',
    });
    expect(track).toHaveBeenCalledExactlyOnceWith(
      event,
      'entry_refused',
      { action: 'view', reason: 'wrong_key' },
      userId
    );
  });

  it('does not report a failure as a refusal', async () => {
    vi.mocked(pullEntries).mockRejectedValue(new Error('database'));

    await expect(viewEntries(event, userId, 'key')).rejects.toThrow('database');
    expect(track).not.toHaveBeenCalled();
  });
});
