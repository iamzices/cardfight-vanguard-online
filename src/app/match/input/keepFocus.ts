import { type Middle, middleOf } from '../../ui/directions.ts';
import { isFree } from '../../ui/focus.ts';
import { hasList, readingFor } from '../modes/index.ts';
import type { ShownMatch } from '../state/shownMatch.ts';
import type { Ui } from '../state/ui.ts';
import { thingOf } from './activate.ts';
import { CARD, CHOICE, FACE, focus, GOAL, kindOf, MAIN, nearest, stopsIn } from './stops.ts';

/** What to press once the table has nothing left to touch. */
const NEXT = [MAIN, CHOICE];

interface FocusKeeper {
  /** A card has been picked up: goes on to the place it is meant for, or to the button for what it can do. */
  follow(): void;
  /** It has been put down again. */
  returnTo(card: number): void;
  /** From here on Space means the main button again. Returns `false` if the keyboard is on nothing it could leave. */
  letGo(): boolean;
  stop(): void;
}

/**
 * Keeps the focus in the game for whoever plays with the keyboard. What has it often disappears: the circle that was
 * chosen, the button that was pressed, the panel that was closed. The focus then moves on to what comes next, so that
 * nobody has to begin at the top again.
 */
export function keepFocus(el: HTMLElement, match: ShownMatch, ui: Ui): FocusKeeper {
  /** Where it was last. `null` while a mouse or a finger plays. */
  let last: { kind: string; at: Middle } | null = null;
  /** The card it was on last; once that is played, its neighbour is the next best. */
  let card: Middle | null = null;
  /** What a panel was opened from. */
  let opener: Element | null = null;
  let frame = 0;

  /** The card the focus is on is shown at the side, just like the one under a mouse. */
  const show = (stop: Element | null): void => {
    const uid = stop && thingOf(stop).uid;
    const def = uid === null ? undefined : match.readable(uid);
    ui.setState({ hovered: def && uid !== null ? { uid, def } : null });
  };
  const moved = ({ target }: FocusEvent): void => {
    if (!(target instanceof Element) || !target.matches(':focus-visible')) return;
    show(target);
    const kind = kindOf(target);
    if (!kind) return;
    last = { kind, at: middleOf(target) };
    if (kind === CARD || kind === FACE) card = last.at;
  };
  const isLost = (): boolean => {
    if (last === null || document.querySelector('dialog[open]')) return false;
    const now = document.activeElement;
    // A card that has had its use is as good as gone, unlike one that was only being read.
    return now === document.body || (last.kind === CARD && now !== null && now.matches(FACE));
  };
  const recover = (): void => {
    if (!last || !isLost() || !match.question()) return;
    const goals = stopsIn(el, [GOAL]);
    const cards = [GOAL, CARD, FACE].includes(last.kind) ? stopsIn(el, [CARD]) : [];
    focus(nearest(goals.length ? goals : cards, card ?? last.at) ?? stopsIn(el, NEXT)[0] ?? stopsIn(el)[0]);
  };
  const changed = (): void => {
    const { inspected, panel } = ui.getState();
    const isOpen = inspected !== null || panel !== null;
    if (isOpen) opener ??= document.activeElement;
    cancelAnimationFrame(frame);
    // By then the screen shows what has changed.
    frame = requestAnimationFrame(() => {
      if (!isOpen) {
        if (isLost()) focus(opener);
        opener = null;
      }
      recover();
    });
  };
  const forget = (): void => {
    last = null;
  };

  el.addEventListener('focusin', moved);
  window.addEventListener('pointerdown', forget, true);
  const unsubscribe = [match.store.subscribe(changed), ui.subscribe(changed)];
  return {
    follow: () =>
      requestAnimationFrame(() => {
        const q = match.question();
        if (!q) return;
        // What can be done with it in its place comes before the places it could go to.
        const goals = readingFor(q).length || hasList(q) ? [] : stopsIn(el, [GOAL]);
        const aim = goals.find((goal) => goal.dataset.uid === String(q.draft.target));
        const free = goals.filter((goal) => !goal.dataset.uid);
        focus(aim ?? nearest(free.length ? free : goals, card ?? [0, 0]) ?? stopsIn(el, NEXT)[0]);
      }),
    returnTo: (uid) => requestAnimationFrame(() => focus(el.querySelector(`[data-uid="${uid}"]${CARD}`))),
    letGo: () => {
      if (last === null || isFree()) return false;
      forget();
      show(null);
      if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
      return true;
    },
    stop: () => {
      cancelAnimationFrame(frame);
      el.removeEventListener('focusin', moved);
      window.removeEventListener('pointerdown', forget, true);
      for (const stop of unsubscribe) stop();
    },
  };
}
