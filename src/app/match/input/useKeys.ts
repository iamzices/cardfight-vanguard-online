/**
 * Playing with the keyboard alone: Tab and arrows move, Enter and Space act, Escape takes back. With nothing to take
 * back it opens the menu.
 */
import { type RefObject, useEffect } from 'react';
import { DIRECTIONS, nearestTowards } from '../../ui/directions.ts';
import { isInTheWay, type ShownMatch } from '../state/shownMatch.ts';
import type { Ui } from '../state/ui.ts';
import { activate, inspect, leaveBe, type Thing, thingOf } from './activate.ts';
import { keepFocus } from './keepFocus.ts';
import { ARROWS, focus, stopsIn } from './stops.ts';

export function useKeys(root: RefObject<HTMLElement | null>, match: ShownMatch, ui: Ui): void {
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const keeper = keepFocus(el, match, ui);
    const held = (): number | null => match.store.getState().draft.held;

    const tab = (back: boolean): void => {
      const all = stopsIn(el);
      const now = all.indexOf(document.activeElement as HTMLElement);
      if (now < 0) focus(back ? all.at(-1) : all[0]);
      else focus(all[(now + (back ? -1 : 1) + all.length) % all.length]);
    };
    const step = (key: string): void => {
      const all = stopsIn(el, ARROWS);
      const now = all.find((stop) => stop === document.activeElement);
      focus(now ? nearestTowards(DIRECTIONS[key]!, now, all) : all[0]);
    };
    const act = (thing: Thing): boolean => {
      const before = held();
      const done = activate(thing, match, ui);
      if (held() !== null && held() !== before) keeper.follow();
      return done;
    };
    const takeBack = (isRepeated: boolean): void => {
      const before = held();
      if (ui.getState().peeking) ui.setState({ peeking: false });
      else if (leaveBe(match, ui)) {
        if (before !== null && held() !== before) keeper.returnTo(before);
      } else if (!match.hurryOn() && !keeper.letGo() && !isRepeated && !el.querySelector('[aria-modal]')) {
        ui.setState({ panel: 'menu' });
      }
    };

    const down = (e: KeyboardEvent): void => {
      const at = document.activeElement;
      const input = at instanceof HTMLInputElement ? at.type : null;
      const letter = e.key.toLowerCase();
      if (
        (e.ctrlKey || e.metaKey) &&
        letter === 'z' &&
        !e.shiftKey &&
        !document.querySelector('dialog[open]')
      ) {
        e.preventDefault();
        match.undo();
        return;
      }
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      // Somebody types there, or goes from one option to the next.
      if (input && input !== 'checkbox' && (input !== 'radio' || DIRECTIONS[e.key])) return;
      if (letter === 'i' && at) {
        const { uid } = thingOf(at);
        if (uid !== null) inspect(uid, match, ui);
        return;
      }
      // Dialogs look after themselves.
      if (document.querySelector('dialog[open]')) return;
      if (letter === 'l') {
        ui.setState(({ panel }) => ({ panel: panel === 'log' ? null : 'log' }));
        return;
      }
      if (e.key === 'Tab') {
        e.preventDefault();
        tab(e.shiftKey);
      } else if (DIRECTIONS[e.key]) {
        e.preventDefault();
        step(e.key);
      } else if (e.key === 'Escape') {
        // Or the browser would close with it what it has just opened.
        e.preventDefault();
        takeBack(e.repeat);
      } else if (e.key === 'Enter' || e.key === ' ') {
        if (e.repeat) {
          e.preventDefault();
          if (match.playing) match.rush(true);
          return;
        }
        // Real buttons press themselves; the click they send arrives below.
        if (at instanceof HTMLButtonElement || input === 'checkbox') return;
        e.preventDefault();
        if (at && at !== document.body && el.contains(at) && act(thingOf(at))) return;
        if (isInTheWay(match.store.getState().notes[0])) match.nextNote();
        else if (!match.pressMain()) match.next();
      }
    };
    /** Also when the window is left, because the key is let go of somewhere else then. */
    const up = (): void => match.rush(false);
    /** Clicks without a pointer come from the keyboard or from assistive technology. */
    const click = (e: MouseEvent): void => {
      if (!(e.target instanceof Element) || e.target.closest('dialog')) return;
      if (e.detail !== 0) {
        // Whoever chooses with the mouse still confirms with a key, which must not press the same button once more.
        e.target.closest('button')?.blur();
      } else if (!e.target.closest('[data-panel]')) act(thingOf(e.target));
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', up);
    el.addEventListener('click', click);
    return () => {
      keeper.stop();
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', up);
      el.removeEventListener('click', click);
    };
  }, [root, match, ui]);
}
