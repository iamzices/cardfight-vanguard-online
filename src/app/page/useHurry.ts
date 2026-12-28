import { useEffect } from 'react';

/**
 * While one page makes way for the next, the browser delivers no press to either of them. Whoever presses something
 * meanwhile is in a hurry: the next page stands there at once, and what lies under the pointer is pressed.
 */
export function useHurry(): void {
  useEffect(() => {
    let early = false;
    const press = (): void => {
      const { activeViewTransition: moving } = document;
      early = !!moving;
      moving?.skipTransition();
    };
    // A finger is only looked for when it lifts, but a mouse button that went down on nothing presses nothing.
    const click = (event: MouseEvent): void => {
      const lost = early;
      early = false;
      // The keyboard clicks as well, without a count, and always on the right thing.
      if (!lost || event.detail === 0) return;
      const there = document.elementFromPoint(event.clientX, event.clientY);
      if (there !== event.target) there?.closest<HTMLElement>('a, button, label')?.click();
    };
    window.addEventListener('pointerdown', press, { capture: true });
    window.addEventListener('click', click, { capture: true });
    return () => {
      window.removeEventListener('pointerdown', press, { capture: true });
      window.removeEventListener('click', click, { capture: true });
    };
  }, []);
}
