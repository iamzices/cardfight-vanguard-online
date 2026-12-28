import { type PointerEvent as ReactPointerEvent, useCallback, useEffect, useRef, useState } from 'react';

export interface CardDrag {
  id: string;
  /** Where it was picked up: `pool` or `main`. */
  from: string;
  x: number;
  y: number;
  /** The `data-drop` of whatever lies under the pointer. */
  over: string | null;
}

/** How far the pointer has to travel before a press becomes a drag. */
const THRESHOLD = 7;

/**
 * Dragging cards between places marked with `data-drop`. On touch screens only sideways movement picks a card
 * up, so that lists still scroll; the elements need `touch-action: pan-y` for that.
 */
export function useCardDrag(onDrop: (drag: CardDrag) => void) {
  const [drag, setDrag] = useState<CardDrag | null>(null);
  const pressed = useRef<{ id: string; from: string; x: number; y: number; pointer: number } | null>(null);
  /** The click that follows a drag must not count as a tap. */
  const justDragged = useRef(false);
  const drop = useRef(onDrop);
  drop.current = onDrop;
  const current = useRef<CardDrag | null>(null);

  useEffect(() => {
    const show = (next: CardDrag | null): void => {
      current.current = next;
      setDrag(next);
    };
    const move = (event: PointerEvent): void => {
      const start = pressed.current;
      if (!start || event.pointerId !== start.pointer) return;
      // Nothing is pressed any more, so the release was missed, for instance behind another window.
      if (!event.buttons) {
        finish(event);
        return;
      }
      const [dx, dy] = [event.clientX - start.x, event.clientY - start.y];
      if (!current.current && Math.hypot(dx, dy) < THRESHOLD) return;
      if (!current.current && event.pointerType === 'touch' && Math.abs(dy) > Math.abs(dx)) {
        pressed.current = null;
        return;
      }
      event.preventDefault();
      const target = document
        .elementFromPoint(event.clientX, event.clientY)
        ?.closest<HTMLElement>('[data-drop]');
      show({
        id: start.id,
        from: start.from,
        x: event.clientX,
        y: event.clientY,
        over: target?.dataset.drop ?? null,
      });
    };
    const finish = (event: PointerEvent): void => {
      const done = current.current;
      pressed.current = null;
      if (!done) return;
      show(null);
      justDragged.current = true;
      setTimeout(() => {
        justDragged.current = false;
      });
      if (event.type === 'pointerup') drop.current(done);
    };
    window.addEventListener('pointermove', move, { passive: false });
    window.addEventListener('pointerup', finish);
    window.addEventListener('pointercancel', finish);
    return () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', finish);
      window.removeEventListener('pointercancel', finish);
    };
  }, []);

  /** Put these on anything that can be picked up. */
  const handle = useCallback(
    (id: string, from: string) => ({
      onPointerDown: (event: ReactPointerEvent): void => {
        if (event.button === 0)
          pressed.current = { id, from, x: event.clientX, y: event.clientY, pointer: event.pointerId };
      },
      onDragStart: (event: { preventDefault: () => void }): void => event.preventDefault(),
    }),
    [],
  );
  /** Whether the click being handled is only the end of a drag. */
  const wasDrag = useCallback((): boolean => justDragged.current, []);
  return { drag, handle, wasDrag };
}
