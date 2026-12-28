import { type PointerEvent, type RefObject, useRef } from 'react';
import { areSheets } from './useMedia.ts';

/** How far down a sheet has to be pulled to be gone, in pixels, or how fast, in pixels per millisecond. */
const FAR = 110;
const FAST = 0.5;

/** On a phone a dialog is a sheet, and can be pulled down and away by its head. Returns what the head listens to. */
export function usePull(sheet: RefObject<HTMLElement | null>, onAway: () => void) {
  const held = useRef<{ y: number; at: number } | null>(null);
  const pulled = (e: PointerEvent): number => (held.current ? Math.max(0, e.clientY - held.current.y) : 0);
  const moveTo = (y: number): void => {
    if (sheet.current) sheet.current.style.translate = y ? `0 ${y}px` : '';
  };
  const letGo = (e: PointerEvent): void => {
    if (!held.current) return;
    const by = pulled(e);
    const away = e.type === 'pointerup' && (by > FAR || by / (e.timeStamp - held.current.at) > FAST);
    held.current = null;
    if (away) {
      onAway();
      return;
    }
    moveTo(0);
    sheet.current?.animate({ translate: [`0 ${by}px`, '0 0'] }, { duration: 240, easing: 'ease-out' });
  };
  return {
    onPointerDown: (e: PointerEvent): void => {
      if (!areSheets() || !e.isPrimary || (e.target as Element).closest('button')) return;
      held.current = { y: e.clientY, at: e.timeStamp };
      e.currentTarget.setPointerCapture(e.pointerId);
    },
    onPointerMove: (e: PointerEvent): void => {
      if (held.current) moveTo(pulled(e));
    },
    onPointerUp: letGo,
    onPointerCancel: letGo,
  };
}
