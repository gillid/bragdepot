import { beforeEach, describe, expect, it, vi } from 'vitest';
import { insertEntries, readEntries } from './queries';
import { insertUsage, saveModelUse } from '#features/limits/server/queries';
import { openEncryptionKey } from '#features/encryption-keys/server/encryption-key';
import { pullEntries } from './pull';
import { pushNotes } from './push';
import { planPush } from './push-plan/plan-push';
import { ModelError } from '#libs/ai/server/model-call';
import {
  requireStorageLeft,
  returnWeeklyPush,
  takeCall,
  takeWeeklyPush,
} from '#features/limits/server/limits';
import { Refusal } from '#libs/http/server/refusal';

vi.mock('#features/encryption-keys/server/encryption-key', () => ({
  openEncryptionKey: vi.fn(),
}));
vi.mock('#features/limits/server/limits', () => ({
  takeCall: vi.fn(),
  takeWeeklyPush: vi.fn(),
  requireShortDraft: vi.fn(),
  requireShortNotes: vi.fn(),
  requireStorageLeft: vi.fn(),
  returnWeeklyPush: vi.fn(),
  storageFull: () => new Refusal('storage_full', 'Full.', 413),
}));
vi.mock('#features/limits/server/queries', () => ({
  insertUsage: vi.fn(),
  saveModelUse: vi.fn(),
}));
vi.mock('./push-plan/plan-push', () => ({ planPush: vi.fn() }));
vi.mock('./queries', () => ({
  insertEntries: vi.fn(),
  readEntries: vi.fn(),
}));

const userId = '0b6f6a3e-9f0e-4a55-8d55-3f6f0a1c2b11';
const createdAt = new Date('2026-03-01T10:00:00.000Z');
const call = {
  model: 'some/model',
  durationMs: 900,
  inputTokens: 10,
  outputTokens: 20,
  costUsd: 0.000034,
};

async function push(notes: string) {
  await pushNotes(userId, 'key', notes);
  const [, , added] = vi.mocked(insertEntries).mock.lastCall ?? [];

  return added ?? [];
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(openEncryptionKey).mockResolvedValue(Buffer.alloc(32, 7));
  vi.mocked(insertEntries).mockResolvedValue('saved');
  vi.mocked(takeWeeklyPush).mockResolvedValue('usage-id');
  vi.mocked(planPush).mockImplementation(async (notes, options) => {
    options?.onCall?.(call);

    return {
      entries: [{ title: notes, content: { action: notes }, lacks: [] }],
      actionless: 0,
    };
  });
});

describe('entries', () => {
  it('stores notes encrypted, and pulls them back', async () => {
    const stored = await push('Fixed a timeout');
    vi.mocked(readEntries).mockResolvedValue(
      stored.map((entry) => ({ ...entry, createdAt, updatedAt: createdAt }))
    );

    expect(stored[0]?.payload.includes('Fixed a timeout')).toBe(false);
    expect(await pullEntries(userId, 'key')).toEqual([
      {
        id: stored[0]?.id,
        action: 'Fixed a timeout',
        createdAt: '2026-03-01T10:00:00.000Z',
      },
    ]);
  });

  it('touches nothing when the key is refused', async () => {
    vi.mocked(openEncryptionKey).mockRejectedValue(new Error('refused'));

    await expect(pushNotes(userId, 'key', 'No')).rejects.toThrow('refused');
    await expect(pullEntries(userId, 'key')).rejects.toThrow('refused');
    expect(insertEntries).not.toHaveBeenCalled();
    expect(readEntries).not.toHaveBeenCalled();
  });

  it('answers with what was saved and how many were left out', async () => {
    vi.mocked(planPush).mockResolvedValue({
      entries: [{ title: 'Timeout', content: { action: 'Fixed' }, lacks: [] }],
      actionless: 2,
    });

    await expect(pushNotes(userId, 'key', 'Fixed')).resolves.toEqual({
      saved: [{ title: 'Timeout', lacks: [] }],
      actionless: 2,
    });
  });

  it('records what the model used on the push', async () => {
    await push('Fixed a timeout');

    expect(saveModelUse).toHaveBeenCalledExactlyOnceWith(userId, 'usage-id', {
      model: 'some/model',
      inputTokens: 10,
      outputTokens: 20,
      costMicroUsd: 34,
    });
  });

  it('records what a failed request used', async () => {
    vi.mocked(planPush).mockImplementation(async (_, options) => {
      options?.onCall?.(call);
      throw new ModelError('NoObject');
    });

    await expect(pushNotes(userId, 'key', 'No')).rejects.toThrow();
    expect(saveModelUse).toHaveBeenCalledOnce();
  });

  it('stores nothing when planning fails', async () => {
    vi.mocked(planPush).mockRejectedValue(new Error('model'));

    await expect(pushNotes(userId, 'key', 'No')).rejects.toThrow('model');
    expect(insertEntries).not.toHaveBeenCalled();
  });

  it('gives the weekly push back when the model is rate limited', async () => {
    vi.mocked(planPush).mockRejectedValue(new ModelError('RateLimit', 429));

    await expect(pushNotes(userId, 'key', 'No')).rejects.toMatchObject({
      code: 'model_rate_limited',
    });
    expect(returnWeeklyPush).toHaveBeenCalledExactlyOnceWith(userId);
  });

  it('keeps the weekly push spent on any other failure', async () => {
    vi.mocked(planPush).mockRejectedValue(new ModelError('TimeoutError'));

    await expect(pushNotes(userId, 'key', 'No')).rejects.toThrow();
    expect(returnWeeklyPush).not.toHaveBeenCalled();
  });

  it('records each pull', async () => {
    vi.mocked(readEntries).mockResolvedValue([]);

    await pullEntries(userId, 'key');

    expect(insertUsage).toHaveBeenCalledExactlyOnceWith(userId, 'pull');
  });

  it('stores nothing when the week is full', async () => {
    vi.mocked(takeWeeklyPush).mockRejectedValue(new Error('weekly'));

    await expect(pushNotes(userId, 'key', 'No')).rejects.toThrow('weekly');
    expect(insertEntries).not.toHaveBeenCalled();
  });

  it('says so when the key was replaced during the push', async () => {
    vi.mocked(insertEntries).mockResolvedValue('wrong_key');

    await expect(pushNotes(userId, 'key', 'No')).rejects.toMatchObject({
      code: 'wrong_key',
    });
  });

  it('takes no weekly push from a full account', async () => {
    vi.mocked(requireStorageLeft).mockRejectedValue(new Error('full'));

    await expect(pushNotes(userId, 'key', 'No')).rejects.toThrow('full');
    expect(takeWeeklyPush).not.toHaveBeenCalled();
  });

  it('says so when the entries do not fit', async () => {
    vi.mocked(insertEntries).mockResolvedValue('storage_full');

    await expect(pushNotes(userId, 'key', 'No')).rejects.toMatchObject({
      code: 'storage_full',
    });
  });

  it('touches nothing in a burst', async () => {
    vi.mocked(takeCall).mockRejectedValue(new Error('burst'));

    await expect(pushNotes(userId, 'key', 'No')).rejects.toThrow('burst');
    await expect(pullEntries(userId, 'key')).rejects.toThrow('burst');
    expect(insertEntries).not.toHaveBeenCalled();
    expect(readEntries).not.toHaveBeenCalled();
  });
});
