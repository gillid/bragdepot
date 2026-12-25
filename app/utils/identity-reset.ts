// A logout may only show as no user; bootstrap resets `$user_state` but not `$user_id`.
export function needsIdentityReset(
  userId: string | undefined,
  previousUserId: string | undefined,
  storedUserId: unknown
) {
  if (previousUserId) return true;

  return Boolean(storedUserId) && storedUserId !== userId;
}
