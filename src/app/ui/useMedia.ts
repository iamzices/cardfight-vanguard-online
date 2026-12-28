/** What the styles know about the screen and the device, for the few cases that they cannot handle alone. */
import { useSyncExternalStore } from 'react';

/** Whether a media query holds right now. */
export function useMedia(query: string): boolean {
  return useSyncExternalStore(
    (changed) => {
      const media = window.matchMedia(query);
      media.addEventListener('change', changed);
      return () => media.removeEventListener('change', changed);
    },
    () => window.matchMedia(query).matches,
  );
}
/** Screens that are taller than they are wide stack things that otherwise stand side by side. */
export const UPRIGHT = '(max-aspect-ratio: 1/1)';
/** A phone, upright or held sideways. */
export const SMALL = '(max-width: 720px), (max-height: 560px)';

/** Whether dialogs are sheets that come up from the bottom edge, as in their styles. */
export const areSheets = (): boolean => window.matchMedia('(max-width: 560px)').matches;
/** Whether a finger is what the device is used with. */
export const isTouched = (): boolean => window.matchMedia('(pointer: coarse)').matches;
