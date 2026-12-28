import { type ReactNode, useEffect, useRef } from 'react';
import { START_TITLE, tabTitle } from '../name.ts';
import { PARTS } from '../state/pages.ts';
import { useRoute } from '../state/router.ts';
import { isFree } from '../ui/focus.ts';

/** Set once the first screen is up. Only later screens take the focus. */
let started = false;

interface TitleProps {
  /** Name of the browser tab. Leave it out on the start page. */
  tab?: string;
  /** Only for screen readers, where the table takes up the whole screen. */
  hidden?: boolean;
  className?: string;
  /** What it says, unless that is the name of the tab. */
  children?: ReactNode;
}

/**
 * The heading of a screen, exactly one per screen. It names the browser tab and takes the focus when the
 * screen opens, so that keyboards and screen readers start at the top of what is new. Where there is something that one
 * would press first, that takes it over (ui/focus.ts).
 */
export function Title({ tab, hidden = false, className, children = tab }: TitleProps) {
  const ref = useRef<HTMLHeadingElement>(null);
  // The settings have an address of their own, but open on top of the screen that is there.
  const name = useRoute().screen === 'settings' ? PARTS.settings : tab;
  useEffect(() => {
    document.title = name ? tabTitle(name) : START_TITLE;
  }, [name]);
  useEffect(() => {
    if (started && isFree()) ref.current?.focus({ preventScroll: true });
    started = true;
  }, []);
  return (
    <h1 ref={ref} tabIndex={-1} className={hidden ? 'visually-hidden' : className}>
      {children}
    </h1>
  );
}
