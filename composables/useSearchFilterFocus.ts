import { nextTick, type Ref } from 'vue';

/** Move focus off a removed chip or reset button into the remaining filters. */
export function useSearchFilterFocus(root: Ref<HTMLElement | null>) {
  return async (alias?: string) => {
    await nextTick();
    const triggers = [
      ...(root.value?.querySelectorAll<HTMLElement>('[data-filter-trigger]') ??
        []),
    ].filter((element) => element.getClientRects().length > 0);
    const target =
      triggers.find((element) => element.dataset.filterTrigger === alias) ??
      triggers[0] ??
      root.value?.querySelector<HTMLInputElement>('input[type="text"]');
    target?.focus({ preventScroll: true });
  };
}
