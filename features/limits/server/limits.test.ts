import { beforeEach, describe, expect, it, vi } from 'vitest';
import { insertUsageWithinWeek, takeBurstSlot } from './queries';
import { requireShortNotes, takeCall, takeWeeklyPush } from './limits';

vi.mock('./queries', () => ({
  takeBurstSlot: vi.fn(),
  insertUsageWithinWeek: vi.fn(),
}));

const userId = '0b6f6a3e-9f0e-4a55-8d55-3f6f0a1c2b11';

beforeEach(() => {
  vi.resetAllMocks();
});

describe('takeCall', () => {
  it('allows bursts of ten calls, one more every six seconds', async () => {
    vi.mocked(takeBurstSlot).mockResolvedValue(true);

    await takeCall(userId);

    expect(takeBurstSlot).toHaveBeenCalledWith(userId, 10, 6);
  });

  it('refuses a call with no slot free', async () => {
    vi.mocked(takeBurstSlot).mockResolvedValue(false);

    await expect(takeCall(userId)).rejects.toMatchObject({
      code: 'burst_limit',
      message: 'Too many calls. Try again in a few seconds.',
    });
  });
});

describe('requireShortNotes', () => {
  it('takes notes of 4000 characters and no more', () => {
    expect(() => requireShortNotes('a'.repeat(4000))).not.toThrow();
    expect(() => requireShortNotes('a'.repeat(4001))).toThrow(
      'Notes are over 4000 characters.'
    );
  });
});

describe('takeWeeklyPush', () => {
  it('takes one of 200 pushes a week', async () => {
    vi.mocked(insertUsageWithinWeek).mockResolvedValue(true);

    await takeWeeklyPush(userId);

    expect(insertUsageWithinWeek).toHaveBeenCalledWith(userId, 'push', 200);
  });

  it('refuses a push when the week is full', async () => {
    vi.mocked(insertUsageWithinWeek).mockResolvedValue(false);

    await expect(takeWeeklyPush(userId)).rejects.toMatchObject({
      code: 'weekly_limit',
      message: expect.stringContaining('Weekly limit of 200 pushes reached.'),
    });
  });
});
