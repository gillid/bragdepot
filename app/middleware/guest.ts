import { useCurrentUser } from '#features/accounts/client/useCurrentUser';

export default defineNuxtRouteMiddleware(() => {
  if (useCurrentUser().value) return navigateTo('/dashboard');
});
