/** Arrow keys on the pages and in their windows. */
import { DIRECTIONS, middleOf, nearestTowards } from './directions.ts';
import { isCalm } from './motion.ts';

/** What arrow keys go through on a page or in a window: cards, decks, and the entries of a menu. */
const STOPS = ':is([data-arrows], [data-arrows] *):is(a, button:enabled)';

/** Whether it could have the focus. In a narrow window half of the deck builder lies hidden behind the other half. */
const isFocusable = (stop: HTMLElement): boolean =>
  stop.offsetParent !== null && getComputedStyle(stop).visibility === 'visible' && !stop.closest('[inert]');

/** Whatever is on top of it, such as a bar that stays where it is while the page scrolls, takes it out of view. */
const isInView = (stop: Element): boolean => stop.contains(document.elementFromPoint(...middleOf(stop)));

/** In the same row, even if one of them stands a little higher. */
function isBeside(one: Element, other: Element): boolean {
  const [a, b] = [one.getBoundingClientRect(), other.getBoundingClientRect()];
  return a.top < b.bottom && b.top < a.bottom;
}

/**
 * Has arrow keys go through whatever is marked with `data-arrows`, or lies in something that is. The first press leads
 * to the first one in view. The match has a table of its own to go around (match/input/useKeys.ts).
 */
export function startArrows(): void {
  window.addEventListener('keydown', (event) => {
    const direction = DIRECTIONS[event.key];
    if (!direction || event.defaultPrevented) return;
    if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    const now = document.activeElement;
    // Fields have a use for them. The way down leads from a search to what it has found.
    if (now?.matches('input, select, textarea') && !(now.matches('[type=search]') && direction[1] > 0))
      return;
    const top = [...document.querySelectorAll('dialog[open]')].at(-1) ?? document;
    const stops = [...top.querySelectorAll<HTMLElement>(STOPS)].filter(isFocusable);
    const at = stops.find((stop) => stop === now);
    const isSideways = direction[0] !== 0;
    const next = at
      ? nearestTowards(
          direction,
          at,
          stops.filter((stop) => isBeside(stop, at) === isSideways),
        )
      : (stops.find(isInView) ?? stops[0]);
    if (!next) return;
    event.preventDefault();
    next.focus({ preventScroll: true });
    // In the middle there is something to see on every side of it, however far it goes on.
    next.scrollIntoView({ block: 'center', behavior: isCalm() || event.repeat ? 'instant' : 'smooth' });
  });
}
