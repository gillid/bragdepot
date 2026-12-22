import type { MaybeRefOrGetter } from 'vue';

export function usePageTitle(title: MaybeRefOrGetter<string>) {
  useHead({ title: () => `${toValue(title)} · BragDepot` });
}
