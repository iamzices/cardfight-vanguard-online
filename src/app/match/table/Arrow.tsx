/** The arrow of an attack: from the attacker to its target, or to the finger that is still choosing one. */
import type { Ref } from 'react';
import { classes } from '../../ui/classes.ts';
import type { Point } from '../core/frame.ts';
import { type Layout, placeOf } from '../core/layout.ts';
import styles from './Arrow.module.css';

/** Points an arrow. Works on the element directly, so that it can follow a finger without any rendering. */
export function aim(el: HTMLElement, from: Point, to: Point): void {
  const length = Math.hypot(to.x - from.x, to.y - from.y);
  el.style.setProperty('--x', `${from.x}px`);
  el.style.setProperty('--y', `${from.y}px`);
  el.style.setProperty('--turn', `${Math.atan2(to.y - from.y, to.x - from.x)}rad`);
  el.style.setProperty('--length', String(Math.max(0, length - 20)));
}

/** From the edge of one card to the edge of another. */
export function between(layout: Layout, from: number, to: number): { from: Point; to: Point } | null {
  const a = placeOf(layout, from);
  const b = placeOf(layout, to);
  if (!a || !b) return null;
  const length = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  const [dx, dy] = [(b.x - a.x) / length, (b.y - a.y) / length];
  // It begins under the attacker and ends where the target begins, whose picture it does not cross.
  const { h } = layout.frame;
  return {
    from: { x: a.x + dx * h * 0.15, y: a.y + dy * h * 0.15 },
    to: { x: b.x - dx * h * 0.47, y: b.y - dy * h * 0.47 },
  };
}

interface ArrowProps {
  ref?: Ref<HTMLDivElement>;
  line?: { from: Point; to: Point };
  /** Only considered so far. */
  tentative?: boolean;
  /** The blow is falling, which uses it up. */
  spent?: boolean;
  /** Placed by whoever holds the ref. */
  free?: boolean;
}

export function Arrow({ ref, line, tentative = false, spent = false, free = false }: ArrowProps) {
  return (
    <div
      ref={(el) => {
        if (el && line) aim(el, line.from, line.to);
        if (typeof ref === 'function') ref(el);
        else if (ref) ref.current = el;
      }}
      className={classes(
        styles.arrow,
        tentative && styles.tentative,
        spent && styles.spent,
        free && styles.free,
      )}
      aria-hidden="true"
    >
      <div className={styles.grow}>
        <div className={styles.shaft}>
          <i />
        </div>
        <svg className={styles.head} viewBox="0 0 40 44" aria-hidden="true">
          <path d="M3 3 38 22 3 41 13 22z" />
          <path d="M3 3 38 22 13 22z" />
        </svg>
      </div>
    </div>
  );
}
