import { type RefObject, useEffect } from 'react';
import { isCalm } from './motion.ts';

/** How much of the way to the pointer is covered in every frame. */
const EASE = 0.09;

/**
 * Lets something lean towards the pointer, as if it were standing in the room. Sets `--lean-x` and `--lean-y` on the
 * element, from -1 to 1, for its styles to make something of. `touched` is for what one holds: it only feels a pointer
 * that is on it, fingers included, instead of a mouse anywhere on the page.
 */
export function useLean(target: RefObject<HTMLElement | null>, { touched = false } = {}): void {
  useEffect(() => {
    const el = target.current;
    if (!el || isCalm()) return;
    const goal = { x: 0, y: 0 };
    const now = { x: 0, y: 0 };
    let frame = 0;
    const step = (): void => {
      now.x += (goal.x - now.x) * EASE;
      now.y += (goal.y - now.y) * EASE;
      el.style.setProperty('--lean-x', now.x.toFixed(3));
      el.style.setProperty('--lean-y', now.y.toFixed(3));
      const settled = Math.abs(goal.x - now.x) + Math.abs(goal.y - now.y) < 0.004;
      frame = settled ? 0 : requestAnimationFrame(step);
    };
    const follow = (x: number, y: number): void => {
      goal.x = x;
      goal.y = y;
      frame ||= requestAnimationFrame(step);
    };
    const room = touched ? el : document.documentElement;
    const move = (e: PointerEvent): void => {
      if (!touched && e.pointerType !== 'mouse') return;
      const { left, top, width, height } = touched
        ? el.getBoundingClientRect()
        : { left: 0, top: 0, width: window.innerWidth, height: window.innerHeight };
      follow(((e.clientX - left) / width) * 2 - 1, ((e.clientY - top) / height) * 2 - 1);
    };
    const leave = (): void => follow(0, 0);
    const end = new AbortController();
    const options = { passive: true, signal: end.signal };
    room.addEventListener('pointermove', move, options);
    room.addEventListener('pointerleave', leave, options);
    room.addEventListener('pointercancel', leave, options);
    return () => {
      cancelAnimationFrame(frame);
      end.abort();
    };
  }, [target, touched]);
}
