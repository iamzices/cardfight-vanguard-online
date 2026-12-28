/** Where the focus goes without being sent there: on a new page, in a question, and on the way back. */
import { type RefObject, useEffect, useRef } from 'react';
import { isTouched } from './useMedia.ts';

/** Whether a key was pressed last, and not a mouse or a finger. Only then does the focus need a frame. */
let byKey = false;
/** Follows what the player presses. */
export function startFocus(): void {
  const pressed = ({ type }: Event): void => {
    byKey = type === 'keydown';
  };
  window.addEventListener('keydown', pressed, { capture: true });
  window.addEventListener('pointerdown', pressed, { capture: true });
}

/** Nothing has the focus yet, or only a title, which gives it to whatever is better. */
export const isFree = (): boolean => document.activeElement?.matches('body, h1, h2') ?? true;

/** Moves the focus, and nothing else: the page stays where it is. */
export function takeFocus(el: HTMLElement | null | undefined): void {
  // A finger has no use for it. In a field it would bring up the keyboard, and an older phone would draw the frame.
  if (isTouched()) return;
  // A browser would also draw the frame after a click on what had the focus already. A field to type in always has it.
  el?.focus({ preventScroll: true, focusVisible: byKey || el.matches(':read-write') });
}

/**
 * For what one would press first on a page or in a question. It has the focus as soon as it is there, so that Enter is
 * enough. Not for anything that one would regret if Enter was pressed once too often, nor on a page that is there to be
 * read, where Space goes on to what is further down.
 */
export function useFirst<T extends HTMLElement>(isFirst = true): RefObject<T | null> {
  const ref = useRef<T>(null);
  // If one comes back to a place further down the page, the title keeps the focus.
  useEffect(() => {
    const el = ref.current;
    if (isFirst && el && isFree() && el.getBoundingClientRect().bottom > 0) takeFocus(el);
  }, [isFirst]);
  return ref;
}
