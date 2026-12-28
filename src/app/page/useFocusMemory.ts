import { useLayoutEffect } from 'react';
import type { Place } from '../state/place.ts';
import { thisStep } from '../state/router.ts';
import { takeFocus } from '../ui/focus.ts';

/**
 * Going back, or loading the page again, returns the focus to the link in the page that has led on from there, unless
 * one has scrolled away from it. After the navigation, which is the same on every page, one begins at the top.
 */
export function useFocusMemory(place: Place): void {
  // By now the page is scrolled to where it was left. Its title and what one would press first come later, and only take
  // the focus if it is free.
  // biome-ignore lint/correctness/useExhaustiveDependencies: another page has come
  useLayoutEffect(() => {
    const { next } = thisStep();
    const link = next && document.querySelector<HTMLElement>(`main a[href="${CSS.escape(next)}"]`);
    if (!link) return;
    const { top, bottom } = link.getBoundingClientRect();
    if (bottom > 0 && top < window.innerHeight) takeFocus(link);
  }, [place]);
}
