/** Everything on the match screen that the keyboard can reach. */
import { type Middle, middleOf } from '../../ui/directions.ts';

export const GOAL = '[data-goal]';
/** Cards that can be used. */
export const CARD = '[data-uid][tabindex="0"]:not([data-goal])';
/** All others that show their face. They can only be read. */
export const FACE = '[data-uid][tabindex="-1"]';
export const MAIN = '[data-note="button"]';
/** One of the cards laid out to choose from. */
const PICK = '[data-pick]';
/** One of the texts to choose from. A question that has these often has no main button. */
export const CHOICE = '[data-choice]';
/**
 * What Tab visits, in this order: places for the card in hand, usable cards, whatever else answers the question, the
 * other buttons, piles, and finally the menu.
 */
const TAB = [
  GOAL,
  CARD,
  PICK,
  CHOICE,
  MAIN,
  `[data-panel]:not(nav) :is(button, input):not(${PICK}, ${CHOICE}, ${MAIN})`,
  '[data-pile]:is(button)',
  'nav[data-panel] button',
];
/** Arrows go to every card as well, or half of the table would be out of reach for somebody who wants to read it. */
export const ARROWS = [...TAB, FACE];
export const kindOf = (stop: Element): string | undefined => ARROWS.find((kind) => stop.matches(kind));

/** Those of some kinds. A note or the result lies over everything else and keeps the focus to itself. */
export function stopsIn(screen: Element, kinds: string[] = TAB): HTMLElement[] {
  const place = [...screen.querySelectorAll('[aria-modal]')].at(-1) ?? screen;
  return kinds.flatMap((kind) =>
    [...place.querySelectorAll<HTMLElement>(kind)]
      .filter((stop) => !(stop as HTMLButtonElement).disabled && stop.offsetParent !== null)
      .map((stop) => ({ stop, box: stop.getBoundingClientRect() }))
      // As one reads: rows from top to bottom, then left to right. A fanned hand counts as one row.
      .sort((a, b) => Math.round((a.box.top - b.box.top) / 60) || a.box.left - b.box.left)
      .map(({ stop }) => stop),
  );
}

export function nearest(stops: HTMLElement[], [x, y]: Middle): HTMLElement | undefined {
  const away = (stop: Element): number => {
    const [a, b] = middleOf(stop);
    return Math.hypot(a - x, b - y);
  };
  return stops.toSorted((a, b) => away(a) - away(b))[0];
}

/** As the `ref` of whatever has just taken the place of the button that was pressed. */
export const focusButton = (place: HTMLElement | null): void => focus(place?.querySelector('button'));

export const focus = (stop: Element | undefined | null): void =>
  (stop as HTMLElement | null | undefined)?.focus({ preventScroll: true });
