export function usePageTitle(title: string) {
  useHead({ title: `${title} · BragDepot` });
}
