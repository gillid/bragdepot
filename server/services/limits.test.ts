import { beforeEach, describe, expect, it, vi } from 'vitest';
import { countEntriesThisWeek, takeBurstSlot } from '../db/limits';
import { checkWeeklyPushes, takeCall } from './limits';

vi.mock('../db/limits', () => ({
  countEntriesThisWeek: vi.fn(),
  takeBurstSlot: vi.fn(),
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

    await expect(takeCall(userId)).rejects.toThrow('Too many calls.');
  });
});

describe('checkWeeklyPushes', () => {
  it('allows the 200th push of a week', async () => {
    vi.mocked(countEntriesThisWeek).mockResolvedValue(199);

    await expect(checkWeeklyPushes(userId)).resolves.toBeUndefined();
  });

  it('refuses the 201st', async () => {
    vi.mocked(countEntriesThisWeek).mockResolvedValue(200);

    await expect(checkWeeklyPushes(userId)).rejects.toThrow(
      'Weekly limit of 200 pushes reached.'
    );
  });
});
