// A logout may only show as no user, so the account the SDK stored counts too.
export function needsIdentityReset(
  userId: string | undefined,
  previousUserId: string | undefined,
  storedUserId: unknown
) {
  if (previousUserId) return true;

  return Boolean(storedUserId) && storedUserId !== userId;
}
