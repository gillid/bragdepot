import { randomUUID } from 'node:crypto';
import { openEncryptionKey } from '#features/encryption-keys/server/encryption-key';
import { Refusal } from '#libs/http/server/refusal';
import {
  requireShortDraft,
  requireShortNotes,
  requireStorageLeft,
  returnWeeklyPush,
  storageFull,
  takeCall,
  takeWeeklyPush,
} from '#features/limits/server/limits';
import { saveModelUse } from '#features/limits/server/queries';
import {
  isRateLimited,
  totalUse,
  type ModelCall,
} from '#libs/ai/server/model-call';
import { hashEncryptionKey } from '#libs/encryption/server/encryption-key';
import { planPush } from './push-plan/plan-push';
import { insertEntries } from './queries';
import { sealEntry } from './seal';

// The ledger takes what a model used, also when its answer then fails the push.
async function planAndRecord(
  userId: string,
  usageId: string,
  notes: string,
  onCall?: (call: ModelCall) => void
) {
  const used: ModelCall[] = [];
  try {
    return await planPush(notes, {
      onCall: (call) => {
        if (call.inputTokens !== undefined) used.push(call);
        onCall?.(call);
      },
    });
  } finally {
    if (used.length > 0) {
      await saveModelUse(userId, usageId, totalUse(used));
    }
  }
}

// A rate limit charges nothing, so the push is given back.
async function planOrReturn(...args: Parameters<typeof planAndRecord>) {
  try {
    return await planAndRecord(...args);
  } catch (error) {
    if (!isRateLimited(error)) throw error;
    await returnWeeklyPush(args[0]);
    throw new Refusal(
      'model_rate_limited',
      'The model is busy. Nothing was saved. Try again in a minute.',
      429
    );
  }
}

// Only ever adds: overlaps and corrections are resolved when entries are pulled.
export async function pushNotes(
  userId: string,
  keyText: string | undefined,
  notes: string,
  onCall?: (call: ModelCall) => void
) {
  await takeCall(userId);
  requireShortNotes(notes);
  const key = await openEncryptionKey(userId, keyText);
  await requireStorageLeft(userId);
  const usageId = await takeWeeklyPush(userId);
  const { entries, actionless } = await planOrReturn(
    userId,
    usageId,
    notes,
    onCall
  );
  const added = entries.map(({ content }) => {
    requireShortDraft(content);
    const id = randomUUID();

    return { id, payload: sealEntry(key, { userId, entryId: id }, content) };
  });
  const saved = await insertEntries(userId, hashEncryptionKey(key), added);
  if (saved === 'storage_full') throw storageFull();
  if (saved === 'wrong_key') {
    throw new Refusal(
      'wrong_key',
      'The key was replaced during the push. Nothing was saved.',
      403
    );
  }

  const listed = entries.map(({ title, lacks }) => ({ title, lacks }));

  return { saved: listed, actionless };
}
