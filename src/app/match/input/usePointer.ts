/** Everything a mouse or a finger can do on the table. Dragged cards are moved directly, without rendering. */
import { type RefObject, useEffect } from 'react';
import type { Point } from '../core/frame.ts';
import { fanIndexAt } from '../core/hand.ts';
import { hasAnswered } from '../state/shownMatch.ts';
import type { Inspected } from '../state/ui.ts';
import { inspect, type Thing, tapOn, thingOf } from './activate.ts';
import { Drag, type DragParts } from './drag.ts';
import { Gesture } from './gesture.ts';

/** The mouse has to rest on a card before it is shown at the side. */
const HOVER_DELAY = 140;
/** Passing over a gap between two cards does not put the first one away. */
const HOVER_GRACE = 60;

interface PointerParts extends DragParts {
  root: RefObject<HTMLElement | null>;
}

export function usePointer({ root, arrow, layout, movers, match, ui }: PointerParts): void {
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    let drag: Drag | null = null;
    /** The pointer that is down. */
    let finger: number | null = null;
    let byTouch = false;
    let resting = 0;

    /** The match fills the window, and what the camera does to it for a moment changes no card's place. */
    const locate = (e: PointerEvent): Point => ({ x: e.clientX, y: e.clientY });
    const onTable = (target: EventTarget | null): target is Element =>
      target instanceof Element && !target.closest('[data-panel], dialog');
    const point = (uid: number | null): void => {
      if (ui.getState().focus !== uid) ui.setState({ focus: uid });
    };
    const handCardAt = ({ x }: Point): number | null => {
      const now = layout.current;
      return now?.hand.length ? (now.hand[fanIndexAt(x, now.hand.length, now.frame)] ?? null) : null;
    };

    const gesture = new Gesture({
      handCardAt,
      isAboveHand: ({ y }) => y < layout.current!.frame.hand.y - 16,
      isPlaying: () => match.playing,
      lift: (uid, at) => {
        drag = Drag.start({ arrow, layout, movers, match, ui }, uid, at, byTouch);
        return drag !== null;
      },
      carry: (at) => drag?.move(at),
      put: (where) => {
        drag?.end(where);
        drag = null;
      },
      point,
      tap: (thing) => {
        tapOn(thing, match, ui);
        return hasAnswered(match.store.getState());
      },
      pick: (uid) => {
        const { cards, held } = match.store.getState().draft;
        if (held !== uid && !cards.includes(uid)) match.tap(uid);
      },
      read: (uid) => inspect(uid, match, ui),
      rush: (on) => match.rush(on),
      after: (ms, run) => {
        const timer = setTimeout(run, ms);
        return () => clearTimeout(timer);
      },
    });

    // ── Pressing ───────────────────────────────────────────────────────────────────────────────

    /** The other mouse button has just called something off, and the menu it asks for belongs to that. */
    let calledOff = false;
    const down = (e: PointerEvent): void => {
      calledOff = false;
      if (finger !== null || e.button !== 0 || !onTable(e.target)) return;
      const at = locate(e);
      const touch = e.pointerType !== 'mouse';
      // Browsers hand a touch to the nearest button; among cards, what lies under the finger is what counts.
      const target = touch ? document.elementFromPoint(e.clientX, e.clientY) : e.target;
      if (!onTable(target)) return;
      const inHand = target.closest<HTMLElement>('[data-uid]')?.dataset.role === 'hand';
      const found = thingOf(target);
      const thing: Thing = inHand ? { ...found, uid: handCardAt(at) } : found;
      el.setPointerCapture(e.pointerId);
      clearTimeout(resting);
      finger = e.pointerId;
      byTouch = touch;
      gesture.down({ at, touch, thing, inHand });
    };
    const move = (e: PointerEvent): void => {
      if (finger === null) {
        if (e.pointerType === 'mouse') hover(e, locate(e));
        return;
      }
      if (e.pointerId !== finger) return;
      // Nothing is pressed any more: the release was missed, for instance behind another window.
      if (e.buttons) gesture.move(locate(e));
      else release(e);
    };
    const up = (e: PointerEvent): void => {
      if (e.pointerId !== finger) return;
      finger = null;
      gesture.up(performance.now());
    };
    const release = (e: PointerEvent): void => {
      if (e.pointerId !== finger) return;
      finger = null;
      gesture.cancel();
    };

    // ── Reading ────────────────────────────────────────────────────────────────────────────────

    /** The card under the mouse, wherever it lies: on the table, in a list, or beside a text. */
    const readable = (target: Element, at: Point): Inspected | null => {
      const lasting = target.closest<HTMLElement>('[data-read]')?.dataset;
      if (lasting?.read) {
        const { read: def, ability } = lasting;
        return { def, ...(ability !== undefined && { ability: Number(ability) }) };
      }
      const inHand = target.closest<HTMLElement>('[data-uid]')?.dataset.role === 'hand';
      const uid = inHand ? handCardAt(at) : thingOf(target).uid;
      // What is held up in the middle is large enough.
      const def = uid === null || match.isShowing(uid) ? undefined : match.readable(uid);
      return def && uid !== null ? { uid, def } : null;
    };
    const isSame = (a: Inspected | null, b: Inspected | null): boolean =>
      a?.uid === b?.uid && a?.def === b?.def && a?.ability === b?.ability;
    let next: Inspected | null = null;
    const hover = (e: PointerEvent, at: Point): void => {
      if (!(e.target instanceof Element)) return;
      const now = layout.current;
      const role = e.target.closest<HTMLElement>('[data-uid]')?.dataset.role;
      const overHand = now !== null && !now.frame.portrait && role === 'hand' && at.y > now.frame.hand.y + 4;
      point(overHand ? handCardAt(at) : null);
      const found = readable(e.target, at);
      if (isSame(found, next)) return;
      next = found;
      clearTimeout(resting);
      const delay = found && !ui.getState().hovered ? HOVER_DELAY : HOVER_GRACE;
      resting = window.setTimeout(() => ui.setState({ hovered: found }), delay);
    };
    const leave = (): void => {
      clearTimeout(resting);
      next = null;
      if (finger !== null) return;
      point(null);
      ui.setState({ hovered: null });
    };

    // ── Everything else a browser does with a press ────────────────────────────────────────────

    /** The other mouse button reads a card, and anywhere else it means "never mind". */
    const menu = (e: MouseEvent): void => {
      if (!onTable(e.target)) return;
      e.preventDefault();
      // A finger that rests asks for a menu as well, but that is seen to already.
      if (calledOff || finger !== null) return;
      const { uid } = thingOf(e.target);
      if (uid !== null) inspect(uid, match, ui);
      else match.cancel();
    };
    /** Pressed while the first button still holds a card, it lets go of it. */
    const pressed = (e: MouseEvent): void => {
      if (e.button === 2 && gesture.active) {
        gesture.cancel();
        calledOff = true;
      }
    };
    const callOff = (e: KeyboardEvent): void => {
      if (e.key !== 'Escape' || !gesture.active) return;
      gesture.cancel();
      e.stopImmediatePropagation();
    };
    /** Keeps the focus ring away from cards that are clicked, so that Space still means the main button. */
    const still = (e: MouseEvent): void => {
      if (!onTable(e.target)) return;
      e.preventDefault();
      if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    };
    /** Otherwise the click that browsers send after a touch would hit whatever has opened under the finger. */
    const touched = (e: TouchEvent): void => {
      if (e.cancelable && onTable(e.target)) e.preventDefault();
    };

    const end = new AbortController();
    const { signal } = end;
    el.addEventListener('pointerdown', down, { signal });
    el.addEventListener('pointermove', move, { signal });
    el.addEventListener('pointerup', up, { signal });
    el.addEventListener('pointercancel', release, { signal });
    el.addEventListener('lostpointercapture', release, { signal });
    el.addEventListener('pointerleave', leave, { signal });
    el.addEventListener('mousedown', pressed, { signal });
    el.addEventListener('mousedown', still, { signal });
    el.addEventListener('contextmenu', menu, { signal });
    // Not when it ends: what was touched may be gone by then, and nobody hears of it any more.
    el.addEventListener('touchstart', touched, { signal, passive: false });
    window.addEventListener('keydown', callOff, { signal, capture: true });
    return () => {
      end.abort();
      clearTimeout(resting);
      gesture.cancel();
    };
  }, [root, arrow, layout, movers, match, ui]);
}
