export default defineNuxtRouteMiddleware(() => {
  if (useCurrentUser().value) return navigateTo('/dashboard');
});
