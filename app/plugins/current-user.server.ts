export default defineNuxtPlugin({
  name: 'current-user',
  enforce: 'pre',
  setup() {
    useCurrentUser().value = useRequestEvent()?.context.user ?? null;
  },
});
